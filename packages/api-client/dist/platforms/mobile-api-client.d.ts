import type { APIResponse, APIClientConfig, RequestConfig, NetworkStatus } from "../types";
import { BaseAPIClient } from "../base-api-client";
export declare class MobileAPIClient extends BaseAPIClient {
    private tokenStorage;
    private netInfo;
    private currentToken;
    private tokenRefreshPromise;
    private offlineService;
    private networkListenerUnsubscribe;
    constructor(config: APIClientConfig);
    /**
     * Initialize mobile-specific services (NetInfo, SecureStore)
     */
    private initializeMobileServices;
    /**
     * Load stored authentication token
     */
    private loadStoredToken;
    /**
     * Store authentication token securely
     */
    setAuthToken(token: string): Promise<void>;
    /**
     * Remove authentication token
     */
    clearAuthToken(): Promise<void>;
    /**
     * Update authorization header
     */
    private updateAuthHeader;
    /**
     * Remove authorization header
     */
    private removeAuthHeader;
    /**
     * Execute HTTP request using fetch API (React Native compatible)
     */
    protected executeRequest<T>(url: string, config: RequestConfig & {
        method?: string;
        body?: string;
    }): Promise<APIResponse<T>>;
    /**
     * Prepare request with authentication headers
     */
    private prepareAuthenticatedRequest;
    /**
     * Handle token refresh logic
     */
    private handleTokenRefresh;
    /**
     * Perform actual token refresh (to be implemented based on auth strategy)
     */
    private performTokenRefresh;
    /**
     * Parse error response safely
     */
    private parseErrorResponse;
    /**
     * Format successful response
     */
    private formatSuccessResponse;
    /**
     * Check network connectivity for mobile
     */
    protected getNetworkStatus(): Promise<NetworkStatus>;
    /**
     * Map NetInfo connection type to our standard types
     */
    private mapConnectionType;
    /**
     * Setup network listener for automatic offline queue processing
     */
    private setupNetworkListener;
    /**
     * Execute request when online (used by offline service)
     */
    private executeOnlineRequest;
    /**
     * Determine if request should be queued when offline
     */
    private shouldQueueOffline;
    /**
     * Get offline queue status
     */
    getOfflineQueueStatus(): {
        queueLength: number;
        isProcessing: boolean;
        oldestAction?: number;
    };
    /**
     * Clear offline queue
     */
    clearOfflineQueue(): Promise<void>;
    /**
     * Add network state listener
     */
    addNetworkListener(callback: (isOnline: boolean) => void): () => void;
    /**
     * Cleanup resources
     */
    destroy(): void;
    /**
     * Create form data for image uploads (mobile)
     */
    protected createImageFormData(images: any[] | string[]): any;
    /**
     * Create form data for avatar upload (mobile)
     */
    protected createAvatarFormData(image: any | string): any;
}
