import type {
  APIResponse,
  APIClientConfig,
  RequestConfig,
  NetworkStatus,
} from "../types";
import { BaseAPIClient, APIError } from "../base-api-client";
import { MobileOfflineService } from "../services/mobile-offline-service";

// Mobile-specific type declarations
declare const fetch: any;
declare const FormData: any;

// React Native NetInfo types (will be available when @react-native-netinfo is installed)
interface NetInfoState {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  type: string;
  details: any;
}

// Token storage interface for React Native
interface TokenStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

// Helper function to safely import optional dependencies
async function safeImport<T>(moduleName: string): Promise<T | null> {
  try {
    return await import(moduleName);
  } catch {
    return null;
  }
}

export class MobileAPIClient extends BaseAPIClient {
  private tokenStorage: TokenStorage | null = null;
  private netInfo: any = null;
  private currentToken: string | null = null;
  private tokenRefreshPromise: Promise<string> | null = null;
  private offlineService: MobileOfflineService | null = null;
  private networkListenerUnsubscribe: (() => void) | null = null;

  constructor(config: APIClientConfig) {
    super(config);
    this.initializeMobileServices();
  }

  /**
   * Initialize mobile-specific services (NetInfo, SecureStore)
   */
  private async initializeMobileServices(): Promise<void> {
    try {
      // Try to import React Native NetInfo
      const NetInfo = await safeImport("@react-native-netinfo/netinfo");
      if (NetInfo) {
        this.netInfo = (NetInfo as any).default || NetInfo;
      }

      // Try to import Expo SecureStore for token storage
      const SecureStore = await safeImport("expo-secure-store");
      if (SecureStore) {
        this.tokenStorage = {
          getItem: (key: string) => (SecureStore as any).getItemAsync(key),
          setItem: (key: string, value: string) =>
            (SecureStore as any).setItemAsync(key, value),
          removeItem: (key: string) =>
            (SecureStore as any).deleteItemAsync(key),
        };
      } else {
        // Fallback to AsyncStorage
        const AsyncStorage = await safeImport(
          "@react-native-async-storage/async-storage"
        );
        if (AsyncStorage) {
          const storage = (AsyncStorage as any).default || AsyncStorage;
          this.tokenStorage = {
            getItem: (key: string) => storage.getItem(key),
            setItem: (key: string, value: string) =>
              storage.setItem(key, value),
            removeItem: (key: string) => storage.removeItem(key),
          };
        }
      }

      // Initialize offline service if enabled
      if (this.config.enableOfflineQueue !== false) {
        this.offlineService = new MobileOfflineService({
          maxQueueSize: this.config.maxOfflineActions || 100,
        });
      }

      // Set up network listener for auto-retry
      if (this.config.autoRetryOnNetworkRestore !== false) {
        this.setupNetworkListener();
      }

      // Load stored token
      await this.loadStoredToken();
    } catch (error) {
      console.warn("Failed to initialize mobile services:", error);
    }
  }

  /**
   * Load stored authentication token
   */
  private async loadStoredToken(): Promise<void> {
    if (!this.tokenStorage) return;

    try {
      const token = await this.tokenStorage.getItem("auth_token");
      if (token) {
        this.currentToken = token;
        this.updateAuthHeader(token);
      }
    } catch (error) {
      console.warn("Failed to load stored token:", error);
    }
  }

  /**
   * Store authentication token securely
   */
  public async setAuthToken(token: string): Promise<void> {
    this.currentToken = token;
    this.updateAuthHeader(token);

    if (this.tokenStorage) {
      try {
        await this.tokenStorage.setItem("auth_token", token);
      } catch (error) {
        console.warn("Failed to store token:", error);
      }
    }
  }

  /**
   * Remove authentication token
   */
  public async clearAuthToken(): Promise<void> {
    this.currentToken = null;
    this.removeAuthHeader();

    if (this.tokenStorage) {
      try {
        await this.tokenStorage.removeItem("auth_token");
      } catch (error) {
        console.warn("Failed to remove token:", error);
      }
    }
  }

  /**
   * Update authorization header
   */
  private updateAuthHeader(token: string): void {
    if (!this.config.headers) {
      this.config.headers = {};
    }
    this.config.headers.Authorization = `Bearer ${token}`;
  }

  /**
   * Remove authorization header
   */
  private removeAuthHeader(): void {
    if (this.config.headers) {
      delete this.config.headers.Authorization;
    }
  }

  /**
   * Execute HTTP request using fetch API (React Native compatible)
   */
  protected async executeRequest<T>(
    url: string,
    config: RequestConfig & { method?: string; body?: string }
  ): Promise<APIResponse<T>> {
    // Check network connectivity before making request
    const networkStatus = await this.getNetworkStatus();
    if (!networkStatus.isOnline) {
      // Queue action for offline processing if enabled
      if (
        this.offlineService &&
        this.shouldQueueOffline(config.method || "GET")
      ) {
        const actionId = await this.offlineService.queueAction(
          config.method || "GET",
          url,
          config.body ? JSON.parse(config.body) : undefined,
          config.headers
        );

        throw new APIError(
          "NETWORK_OFFLINE",
          "No internet connection. Action queued for when connection is restored.",
          0,
          { networkStatus, queuedActionId: actionId }
        );
      }

      throw new APIError(
        "NETWORK_OFFLINE",
        "No internet connection available",
        0,
        { networkStatus }
      );
    }

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      config.timeout || this.config.timeout || 10000
    );

    try {
      // Prepare request with authentication
      const requestConfig = await this.prepareAuthenticatedRequest(config);

      const response = await fetch(url, {
        method: requestConfig.method || "GET",
        headers: requestConfig.headers,
        body: requestConfig.body,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Handle authentication errors
      if (response.status === 401) {
        const refreshed = await this.handleTokenRefresh();
        if (refreshed) {
          // Retry request with new token
          const retryConfig = await this.prepareAuthenticatedRequest(config);
          const retryResponse = await fetch(url, {
            method: retryConfig.method || "GET",
            headers: retryConfig.headers,
            body: retryConfig.body,
          });

          if (!retryResponse.ok) {
            const errorData = await this.parseErrorResponse(retryResponse);
            throw new APIError(
              errorData.code || "HTTP_ERROR",
              errorData.message || `HTTP ${retryResponse.status}`,
              retryResponse.status,
              errorData
            );
          }

          const retryData = await retryResponse.json();
          return this.formatSuccessResponse(retryData, retryResponse.status);
        } else {
          // Token refresh failed, clear stored token
          await this.clearAuthToken();
          throw new APIError(
            "AUTH_EXPIRED",
            "Authentication expired, please login again",
            401
          );
        }
      }

      if (!response.ok) {
        const errorData = await this.parseErrorResponse(response);
        throw new APIError(
          errorData.code || "HTTP_ERROR",
          errorData.message || `HTTP ${response.status}`,
          response.status,
          errorData
        );
      }

      const data = await response.json();
      return this.formatSuccessResponse(data, response.status);
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof APIError) {
        throw error;
      }

      if ((error as any).name === "AbortError") {
        throw new APIError("TIMEOUT_ERROR", "Request timeout", 408);
      }

      // Handle network errors
      if ((error as any).message?.includes("Network request failed")) {
        throw new APIError(
          "NETWORK_ERROR",
          "Network connection failed. Please check your internet connection.",
          0,
          error
        );
      }

      throw new APIError(
        "UNKNOWN_ERROR",
        "An unexpected error occurred",
        500,
        error
      );
    }
  }

  /**
   * Prepare request with authentication headers
   */
  private async prepareAuthenticatedRequest(
    config: RequestConfig & { method?: string; body?: string }
  ): Promise<RequestConfig & { method?: string; body?: string }> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...this.config.headers,
      ...config.headers,
    };

    // Add current token if available
    if (this.currentToken) {
      headers.Authorization = `Bearer ${this.currentToken}`;
    }

    return {
      ...config,
      headers,
    };
  }

  /**
   * Handle token refresh logic
   */
  private async handleTokenRefresh(): Promise<boolean> {
    // Prevent multiple simultaneous refresh attempts
    if (this.tokenRefreshPromise) {
      try {
        await this.tokenRefreshPromise;
        return true;
      } catch {
        return false;
      }
    }

    this.tokenRefreshPromise = this.performTokenRefresh();

    try {
      const newToken = await this.tokenRefreshPromise;
      await this.setAuthToken(newToken);
      return true;
    } catch (error) {
      console.warn("Token refresh failed:", error);
      return false;
    } finally {
      this.tokenRefreshPromise = null;
    }
  }

  /**
   * Perform actual token refresh (to be implemented based on auth strategy)
   */
  private async performTokenRefresh(): Promise<string> {
    // This would typically call a refresh endpoint
    // For now, throw an error to indicate refresh is not implemented
    throw new APIError(
      "REFRESH_NOT_IMPLEMENTED",
      "Token refresh not implemented",
      501
    );
  }

  /**
   * Parse error response safely
   */
  private async parseErrorResponse(response: any): Promise<any> {
    try {
      return await response.json();
    } catch {
      return {
        code: "PARSE_ERROR",
        message: `HTTP ${response.status} ${response.statusText}`,
      };
    }
  }

  /**
   * Format successful response
   */
  private formatSuccessResponse<T>(data: any, status: number): APIResponse<T> {
    return {
      data,
      success: true,
      message: data.message,
      status,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Check network connectivity for mobile
   */
  protected async getNetworkStatus(): Promise<NetworkStatus> {
    if (this.netInfo) {
      try {
        const state: NetInfoState = await this.netInfo.fetch();
        return {
          isOnline:
            state.isConnected === true && state.isInternetReachable !== false,
          connectionType: this.mapConnectionType(state.type),
        };
      } catch (error) {
        console.warn("Failed to get network status:", error);
      }
    }

    // Fallback: assume online
    return {
      isOnline: true,
      connectionType: "unknown",
    };
  }

  /**
   * Map NetInfo connection type to our standard types
   */
  private mapConnectionType(
    type: string
  ): "wifi" | "cellular" | "ethernet" | "unknown" {
    switch (type?.toLowerCase()) {
      case "wifi":
        return "wifi";
      case "cellular":
      case "2g":
      case "3g":
      case "4g":
      case "5g":
        return "cellular";
      case "ethernet":
        return "ethernet";
      default:
        return "unknown";
    }
  }

  /**
   * Setup network listener for automatic offline queue processing
   */
  private setupNetworkListener(): void {
    if (this.netInfo && this.offlineService) {
      this.networkListenerUnsubscribe = this.netInfo.addEventListener(
        (state: NetInfoState) => {
          const isOnline =
            state.isConnected === true && state.isInternetReachable !== false;

          if (isOnline && this.offlineService) {
            // Process offline queue when network is restored
            this.offlineService
              .processQueue((method, url, data, headers) =>
                this.executeOnlineRequest(url, {
                  method,
                  body: data ? JSON.stringify(data) : undefined,
                  headers,
                })
              )
              .catch((error) => {
                console.warn("Failed to process offline queue:", error);
              });
          }
        }
      );
    }
  }

  /**
   * Execute request when online (used by offline service)
   */
  private async executeOnlineRequest<T>(
    url: string,
    config: RequestConfig & { method?: string; body?: string }
  ): Promise<APIResponse<T>> {
    // This is similar to executeRequest but without offline handling
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      config.timeout || this.config.timeout || 10000
    );

    try {
      const requestConfig = await this.prepareAuthenticatedRequest(config);

      const response = await fetch(url, {
        method: requestConfig.method || "GET",
        headers: requestConfig.headers,
        body: requestConfig.body,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await this.parseErrorResponse(response);
        throw new APIError(
          errorData.code || "HTTP_ERROR",
          errorData.message || `HTTP ${response.status}`,
          response.status,
          errorData
        );
      }

      const data = await response.json();
      return this.formatSuccessResponse(data, response.status);
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Determine if request should be queued when offline
   */
  private shouldQueueOffline(method: string): boolean {
    // Only queue non-GET requests (mutations)
    return ["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase());
  }

  /**
   * Get offline queue status
   */
  public getOfflineQueueStatus() {
    return (
      this.offlineService?.getQueueStatus() || {
        queueLength: 0,
        isProcessing: false,
      }
    );
  }

  /**
   * Clear offline queue
   */
  public async clearOfflineQueue(): Promise<void> {
    if (this.offlineService) {
      await this.offlineService.clearQueue();
    }
  }

  /**
   * Add network state listener
   */
  public addNetworkListener(callback: (isOnline: boolean) => void): () => void {
    if (this.netInfo) {
      const unsubscribe = this.netInfo.addEventListener(
        (state: NetInfoState) => {
          const isOnline =
            state.isConnected === true && state.isInternetReachable !== false;
          callback(isOnline);
        }
      );
      return unsubscribe;
    }

    // Return no-op function if NetInfo is not available
    return () => {};
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    if (this.networkListenerUnsubscribe) {
      this.networkListenerUnsubscribe();
      this.networkListenerUnsubscribe = null;
    }
  }

  /**
   * Create form data for image uploads (mobile)
   */
  protected createImageFormData(images: any[] | string[]): any {
    // For React Native, this would create FormData with file URIs
    const formData = new FormData();

    images.forEach((image, index) => {
      if (typeof image === "string") {
        // Handle file URI or base64
        formData.append(`image_${index}`, {
          uri: image,
          type: "image/jpeg",
          name: `image_${index}.jpg`,
        } as any);
      } else {
        formData.append(`image_${index}`, image);
      }
    });

    return formData;
  }

  /**
   * Create form data for avatar upload (mobile)
   */
  protected createAvatarFormData(image: any | string): any {
    const formData = new FormData();

    if (typeof image === "string") {
      formData.append("avatar", {
        uri: image,
        type: "image/jpeg",
        name: "avatar.jpg",
      } as any);
    } else {
      formData.append("avatar", image);
    }

    return formData;
  }
}
