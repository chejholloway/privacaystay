import type {
  APIResponse,
  PaginatedResponse,
} from "@vacation-rental/shared-types";
import type {
  APIClientConfig,
  RequestConfig,
  NetworkStatus,
  RetryConfig,
} from "./types";
import { APIError } from "./types";

export { APIError };

export abstract class BaseAPIClient {
  protected config: APIClientConfig;
  protected retryConfig: RetryConfig;

  constructor(config: APIClientConfig) {
    this.config = {
      timeout: 10000,
      retries: 3,
      ...config,
    };

    this.retryConfig = {
      maxRetries: this.config.retries || 3,
      baseDelay: 1000,
      maxDelay: 10000,
      backoffFactor: 2,
    };
  }

  /**
   * Make HTTP request with retry logic and error handling
   */
  protected async request<T>(
    method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<APIResponse<T>> {
    const url = `${this.config.baseURL}${endpoint}`;
    const requestConfig = await this.prepareRequestConfig(method, data, config);

    let lastError: Error;

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        const response = await this.executeRequest<T>(url, requestConfig);

        if (this.config.onResponse) {
          return await this.config.onResponse(response);
        }

        return response;
      } catch (error) {
        lastError = error as Error;

        if (
          attempt === this.retryConfig.maxRetries ||
          !this.shouldRetry(error as APIError)
        ) {
          break;
        }

        await this.delay(this.calculateRetryDelay(attempt));
      }
    }

    const apiError = this.createAPIError(lastError!);
    if (this.config.onError) {
      await this.config.onError(apiError);
    }

    throw apiError;
  }

  /**
   * Platform-specific request execution (to be implemented by platform-specific clients)
   */
  protected abstract executeRequest<T>(
    url: string,
    config: RequestConfig
  ): Promise<APIResponse<T>>;

  /**
   * Check network connectivity (to be implemented by platform-specific clients)
   */
  protected abstract getNetworkStatus(): Promise<NetworkStatus>;

  /**
   * Prepare request configuration
   */
  private async prepareRequestConfig(
    method: string,
    data?: any,
    config?: RequestConfig
  ): Promise<RequestConfig> {
    let requestConfig: RequestConfig = {
      headers: {
        "Content-Type": "application/json",
        ...this.config.headers,
        ...config?.headers,
      },
      timeout: config?.timeout || this.config.timeout,
      ...config,
    };

    // Add method and data to config
    (requestConfig as any).method = method;
    if (data) {
      (requestConfig as any).body = JSON.stringify(data);
    }

    if (this.config.onRequest) {
      requestConfig = await this.config.onRequest(requestConfig);
    }

    return requestConfig;
  }

  /**
   * Determine if request should be retried
   */
  private shouldRetry(error: APIError): boolean {
    // Don't retry client errors (4xx) except for specific cases
    if (error.status && error.status >= 400 && error.status < 500) {
      // Retry on 408 (timeout), 429 (rate limit), and network errors
      return error.status === 408 || error.status === 429;
    }

    // Retry on server errors (5xx) and network errors
    return true;
  }

  /**
   * Calculate delay for retry with exponential backoff
   */
  private calculateRetryDelay(attempt: number): number {
    const delay =
      this.retryConfig.baseDelay *
      Math.pow(this.retryConfig.backoffFactor, attempt);
    return Math.min(delay, this.retryConfig.maxDelay);
  }

  /**
   * Create standardized API error
   */
  private createAPIError(error: Error): APIError {
    if (error instanceof APIError) {
      return error;
    }

    // Handle different types of errors
    if (error.name === "TypeError" && error.message.includes("fetch")) {
      return new APIError(
        "NETWORK_ERROR",
        "Network connection failed",
        0,
        error
      );
    }

    if (error.name === "AbortError" || error.message.includes("timeout")) {
      return new APIError("TIMEOUT_ERROR", "Request timeout", 408, error);
    }

    return new APIError("UNKNOWN_ERROR", error.message, 500, error);
  }

  /**
   * Delay utility for retries
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * GET request helper
   */
  protected get<T>(
    endpoint: string,
    config?: RequestConfig
  ): Promise<APIResponse<T>> {
    return this.request<T>("GET", endpoint, undefined, config);
  }

  /**
   * POST request helper
   */
  protected post<T>(
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<APIResponse<T>> {
    return this.request<T>("POST", endpoint, data, config);
  }

  /**
   * PUT request helper
   */
  protected put<T>(
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<APIResponse<T>> {
    return this.request<T>("PUT", endpoint, data, config);
  }

  /**
   * DELETE request helper
   */
  protected delete<T>(
    endpoint: string,
    config?: RequestConfig
  ): Promise<APIResponse<T>> {
    return this.request<T>("DELETE", endpoint, undefined, config);
  }

  /**
   * PATCH request helper
   */
  protected patch<T>(
    endpoint: string,
    data?: any,
    config?: RequestConfig
  ): Promise<APIResponse<T>> {
    return this.request<T>("PATCH", endpoint, data, config);
  }
}
