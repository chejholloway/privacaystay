"use strict";
const __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    let desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
const __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
const __importStar = (this && this.__importStar) || (function () {
    let ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            const ar = [];
            for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        const result = {};
        if (mod != null) for (let k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobileAPIClient = void 0;
const base_api_client_1 = require("../base-api-client");
const mobile_offline_service_1 = require("../services/mobile-offline-service");
// Helper function to safely import optional dependencies
async function safeImport(moduleName) {
    try {
        return await Promise.resolve(`${moduleName}`).then(s => __importStar(require(s)));
    }
    catch {
        return null;
    }
}
class MobileAPIClient extends base_api_client_1.BaseAPIClient {
    tokenStorage = null;
    netInfo = null;
    currentToken = null;
    tokenRefreshPromise = null;
    offlineService = null;
    networkListenerUnsubscribe = null;
    constructor(config) {
        super(config);
        this.initializeMobileServices();
    }
    /**
     * Initialize mobile-specific services (NetInfo, SecureStore)
     */
    async initializeMobileServices() {
        try {
            // Try to import React Native NetInfo
            const NetInfo = await safeImport('@react-native-netinfo/netinfo');
            if (NetInfo) {
                this.netInfo = NetInfo.default || NetInfo;
            }
            // Try to import Expo SecureStore for token storage
            const SecureStore = await safeImport('expo-secure-store');
            if (SecureStore) {
                this.tokenStorage = {
                    getItem: (key) => SecureStore.getItemAsync(key),
                    setItem: (key, value) => SecureStore.setItemAsync(key, value),
                    removeItem: (key) => SecureStore.deleteItemAsync(key),
                };
            }
            else {
                // Fallback to AsyncStorage
                const AsyncStorage = await safeImport('@react-native-async-storage/async-storage');
                if (AsyncStorage) {
                    const storage = AsyncStorage.default || AsyncStorage;
                    this.tokenStorage = {
                        getItem: (key) => storage.getItem(key),
                        setItem: (key, value) => storage.setItem(key, value),
                        removeItem: (key) => storage.removeItem(key),
                    };
                }
            }
            // Initialize offline service if enabled
            if (this.config.enableOfflineQueue !== false) {
                this.offlineService = new mobile_offline_service_1.MobileOfflineService({
                    maxQueueSize: this.config.maxOfflineActions || 100,
                });
            }
            // Set up network listener for auto-retry
            if (this.config.autoRetryOnNetworkRestore !== false) {
                this.setupNetworkListener();
            }
            // Load stored token
            await this.loadStoredToken();
        }
        catch (error) {
            console.warn('Failed to initialize mobile services:', error);
        }
    }
    /**
     * Load stored authentication token
     */
    async loadStoredToken() {
        if (!this.tokenStorage)
            return;
        try {
            const token = await this.tokenStorage.getItem('auth_token');
            if (token) {
                this.currentToken = token;
                this.updateAuthHeader(token);
            }
        }
        catch (error) {
            console.warn('Failed to load stored token:', error);
        }
    }
    /**
     * Store authentication token securely
     */
    async setAuthToken(token) {
        this.currentToken = token;
        this.updateAuthHeader(token);
        if (this.tokenStorage) {
            try {
                await this.tokenStorage.setItem('auth_token', token);
            }
            catch (error) {
                console.warn('Failed to store token:', error);
            }
        }
    }
    /**
     * Remove authentication token
     */
    async clearAuthToken() {
        this.currentToken = null;
        this.removeAuthHeader();
        if (this.tokenStorage) {
            try {
                await this.tokenStorage.removeItem('auth_token');
            }
            catch (error) {
                console.warn('Failed to remove token:', error);
            }
        }
    }
    /**
     * Update authorization header
     */
    updateAuthHeader(token) {
        if (!this.config.headers) {
            this.config.headers = {};
        }
        this.config.headers.Authorization = `Bearer ${token}`;
    }
    /**
     * Remove authorization header
     */
    removeAuthHeader() {
        if (this.config.headers) {
            delete this.config.headers.Authorization;
        }
    }
    /**
     * Execute HTTP request using fetch API (React Native compatible)
     */
    async executeRequest(url, config) {
        // Check network connectivity before making request
        const networkStatus = await this.getNetworkStatus();
        if (!networkStatus.isOnline) {
            // Queue action for offline processing if enabled
            if (this.offlineService && this.shouldQueueOffline(config.method || 'GET')) {
                const actionId = await this.offlineService.queueAction(config.method || 'GET', url, config.body ? JSON.parse(config.body) : undefined, config.headers);
                throw new base_api_client_1.APIError("NETWORK_OFFLINE", "No internet connection. Action queued for when connection is restored.", 0, { networkStatus, queuedActionId: actionId });
            }
            throw new base_api_client_1.APIError("NETWORK_OFFLINE", "No internet connection available", 0, { networkStatus });
        }
        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), config.timeout || this.config.timeout || 10000);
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
                        throw new base_api_client_1.APIError(errorData.code || "HTTP_ERROR", errorData.message || `HTTP ${retryResponse.status}`, retryResponse.status, errorData);
                    }
                    const retryData = await retryResponse.json();
                    return this.formatSuccessResponse(retryData, retryResponse.status);
                }
                else {
                    // Token refresh failed, clear stored token
                    await this.clearAuthToken();
                    throw new base_api_client_1.APIError("AUTH_EXPIRED", "Authentication expired, please login again", 401);
                }
            }
            if (!response.ok) {
                const errorData = await this.parseErrorResponse(response);
                throw new base_api_client_1.APIError(errorData.code || "HTTP_ERROR", errorData.message || `HTTP ${response.status}`, response.status, errorData);
            }
            const data = await response.json();
            return this.formatSuccessResponse(data, response.status);
        }
        catch (error) {
            clearTimeout(timeoutId);
            if (error instanceof base_api_client_1.APIError) {
                throw error;
            }
            if (error.name === "AbortError") {
                throw new base_api_client_1.APIError("TIMEOUT_ERROR", "Request timeout", 408);
            }
            // Handle network errors
            if (error.message?.includes('Network request failed')) {
                throw new base_api_client_1.APIError("NETWORK_ERROR", "Network connection failed. Please check your internet connection.", 0, error);
            }
            throw new base_api_client_1.APIError("UNKNOWN_ERROR", "An unexpected error occurred", 500, error);
        }
    }
    /**
     * Prepare request with authentication headers
     */
    async prepareAuthenticatedRequest(config) {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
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
    async handleTokenRefresh() {
        // Prevent multiple simultaneous refresh attempts
        if (this.tokenRefreshPromise) {
            try {
                await this.tokenRefreshPromise;
                return true;
            }
            catch {
                return false;
            }
        }
        this.tokenRefreshPromise = this.performTokenRefresh();
        try {
            const newToken = await this.tokenRefreshPromise;
            await this.setAuthToken(newToken);
            return true;
        }
        catch (error) {
            console.warn('Token refresh failed:', error);
            return false;
        }
        finally {
            this.tokenRefreshPromise = null;
        }
    }
    /**
     * Perform actual token refresh (to be implemented based on auth strategy)
     */
    async performTokenRefresh() {
        // This would typically call a refresh endpoint
        // For now, throw an error to indicate refresh is not implemented
        throw new base_api_client_1.APIError("REFRESH_NOT_IMPLEMENTED", "Token refresh not implemented", 501);
    }
    /**
     * Parse error response safely
     */
    async parseErrorResponse(response) {
        try {
            return await response.json();
        }
        catch {
            return {
                code: "PARSE_ERROR",
                message: `HTTP ${response.status} ${response.statusText}`,
            };
        }
    }
    /**
     * Format successful response
     */
    formatSuccessResponse(data, status) {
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
    async getNetworkStatus() {
        if (this.netInfo) {
            try {
                const state = await this.netInfo.fetch();
                return {
                    isOnline: state.isConnected === true && state.isInternetReachable !== false,
                    connectionType: this.mapConnectionType(state.type),
                };
            }
            catch (error) {
                console.warn('Failed to get network status:', error);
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
    mapConnectionType(type) {
        switch (type?.toLowerCase()) {
            case 'wifi':
                return 'wifi';
            case 'cellular':
            case '2g':
            case '3g':
            case '4g':
            case '5g':
                return 'cellular';
            case 'ethernet':
                return 'ethernet';
            default:
                return 'unknown';
        }
    }
    /**
     * Setup network listener for automatic offline queue processing
     */
    setupNetworkListener() {
        if (this.netInfo && this.offlineService) {
            this.networkListenerUnsubscribe = this.netInfo.addEventListener((state) => {
                const isOnline = state.isConnected === true && state.isInternetReachable !== false;
                if (isOnline && this.offlineService) {
                    // Process offline queue when network is restored
                    this.offlineService.processQueue((method, url, data, headers) => this.executeOnlineRequest(url, { method, body: data ? JSON.stringify(data) : undefined, headers })).catch(error => {
                        console.warn('Failed to process offline queue:', error);
                    });
                }
            });
        }
    }
    /**
     * Execute request when online (used by offline service)
     */
    async executeOnlineRequest(url, config) {
        // This is similar to executeRequest but without offline handling
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), config.timeout || this.config.timeout || 10000);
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
                throw new base_api_client_1.APIError(errorData.code || "HTTP_ERROR", errorData.message || `HTTP ${response.status}`, response.status, errorData);
            }
            const data = await response.json();
            return this.formatSuccessResponse(data, response.status);
        }
        catch (error) {
            clearTimeout(timeoutId);
            throw error;
        }
    }
    /**
     * Determine if request should be queued when offline
     */
    shouldQueueOffline(method) {
        // Only queue non-GET requests (mutations)
        return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
    }
    /**
     * Get offline queue status
     */
    getOfflineQueueStatus() {
        return this.offlineService?.getQueueStatus() || {
            queueLength: 0,
            isProcessing: false,
        };
    }
    /**
     * Clear offline queue
     */
    async clearOfflineQueue() {
        if (this.offlineService) {
            await this.offlineService.clearQueue();
        }
    }
    /**
     * Add network state listener
     */
    addNetworkListener(callback) {
        if (this.netInfo) {
            const unsubscribe = this.netInfo.addEventListener((state) => {
                const isOnline = state.isConnected === true && state.isInternetReachable !== false;
                callback(isOnline);
            });
            return unsubscribe;
        }
        // Return no-op function if NetInfo is not available
        return () => { };
    }
    /**
     * Cleanup resources
     */
    destroy() {
        if (this.networkListenerUnsubscribe) {
            this.networkListenerUnsubscribe();
            this.networkListenerUnsubscribe = null;
        }
    }
    /**
     * Create form data for image uploads (mobile)
     */
    createImageFormData(images) {
        // For React Native, this would create FormData with file URIs
        const formData = new FormData();
        images.forEach((image, index) => {
            if (typeof image === "string") {
                // Handle file URI or base64
                formData.append(`image_${index}`, {
                    uri: image,
                    type: "image/jpeg",
                    name: `image_${index}.jpg`,
                });
            }
            else {
                formData.append(`image_${index}`, image);
            }
        });
        return formData;
    }
    /**
     * Create form data for avatar upload (mobile)
     */
    createAvatarFormData(image) {
        const formData = new FormData();
        if (typeof image === "string") {
            formData.append("avatar", {
                uri: image,
                type: "image/jpeg",
                name: "avatar.jpg",
            });
        }
        else {
            formData.append("avatar", image);
        }
        return formData;
    }
}
exports.MobileAPIClient = MobileAPIClient;
