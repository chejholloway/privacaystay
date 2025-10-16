import type { APIResponse } from '@vacation-rental/shared-types';
import type { APIClientConfig, RequestConfig, NetworkStatus, RetryConfig } from './types';
import { APIError } from './types';
export { APIError };
export declare abstract class BaseAPIClient {
    protected config: APIClientConfig;
    protected retryConfig: RetryConfig;
    constructor(config: APIClientConfig);
    /**
     * Make HTTP request with retry logic and error handling
     */
    protected request<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH', endpoint: string, data?: any, config?: RequestConfig): Promise<APIResponse<T>>;
    /**
     * Platform-specific request execution (to be implemented by platform-specific clients)
     */
    protected abstract executeRequest<T>(url: string, config: RequestConfig): Promise<APIResponse<T>>;
    /**
     * Check network connectivity (to be implemented by platform-specific clients)
     */
    protected abstract getNetworkStatus(): Promise<NetworkStatus>;
    /**
     * Prepare request configuration
     */
    private prepareRequestConfig;
    /**
     * Determine if request should be retried
     */
    private shouldRetry;
    /**
     * Calculate delay for retry with exponential backoff
     */
    private calculateRetryDelay;
    /**
     * Create standardized API error
     */
    private createAPIError;
    /**
     * Delay utility for retries
     */
    private delay;
    /**
     * GET request helper
     */
    protected get<T>(endpoint: string, config?: RequestConfig): Promise<APIResponse<T>>;
    /**
     * POST request helper
     */
    protected post<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<APIResponse<T>>;
    /**
     * PUT request helper
     */
    protected put<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<APIResponse<T>>;
    /**
     * DELETE request helper
     */
    protected delete<T>(endpoint: string, config?: RequestConfig): Promise<APIResponse<T>>;
    /**
     * PATCH request helper
     */
    protected patch<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<APIResponse<T>>;
}
