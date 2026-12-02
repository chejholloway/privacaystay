import { performanceMonitor } from "../performance/PerformanceMonitor";
import { logger } from "../logging/Logger";

export interface ApiRequestConfig {
  url: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
  duration: number;
}

export class PerformanceApiClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;
  private defaultTimeout: number = 10000; // 10 seconds

  constructor(baseURL: string, defaultHeaders: Record<string, string> = {}) {
    this.baseURL = baseURL;
    this.defaultHeaders = {
      "Content-Type": "application/json",
      ...defaultHeaders,
    };
  }

  public async request<T = any>(
    config: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    const startTime = Date.now();
    const fullUrl = `${this.baseURL}${config.url}`;

    try {
      logger.debug(`API Request: ${config.method} ${fullUrl}`);

      // AbortSignal.timeout is not available in React Native, use AbortController instead
      const abortController = new AbortController();
      const timeoutId = setTimeout(() => {
        abortController.abort();
      }, config.timeout || this.defaultTimeout);

      const requestConfig: RequestInit = {
        method: config.method,
        headers: {
          ...this.defaultHeaders,
          ...config.headers,
        },
        signal: abortController.signal,
      };

      if (config.body && config.method !== "GET") {
        requestConfig.body = JSON.stringify(config.body);
      }

      const response = await fetch(fullUrl, requestConfig);
      clearTimeout(timeoutId);
      const responseText = await response.text();

      let data!: T;
      try {
        data = responseText ? JSON.parse(responseText) : null;
      } catch {
        data = responseText as any;
      }

      const duration = Date.now() - startTime;
      const responseSize = new Blob([responseText]).size;

      // Record performance metrics
      performanceMonitor.recordNetworkRequest({
        url: config.url,
        method: config.method,
        duration,
        status: response.status,
        size: responseSize,
        timestamp: Date.now(),
      });

      const apiResponse: ApiResponse<T> = {
        data,
        status: response.status,
        headers: this.parseHeaders(response.headers),
        duration,
      };

      if (!response.ok) {
        logger.warn(
          `API Error: ${config.method} ${fullUrl} - ${response.status}`,
          {
            status: response.status,
            duration,
            response: data,
          }
        );
        throw new ApiError(
          response.status,
          response.statusText,
          data,
          duration
        );
      }

      logger.debug(
        `API Success: ${config.method} ${fullUrl} - ${response.status} (${duration}ms)`
      );
      return apiResponse;
    } catch (error) {
      const duration = Date.now() - startTime;

      // Record failed request metrics
      performanceMonitor.recordNetworkRequest({
        url: config.url,
        method: config.method,
        duration,
        status: error instanceof ApiError ? error.status : 0,
        size: 0,
        timestamp: Date.now(),
      });

      logger.error(`API Request Failed: ${config.method} ${fullUrl}`, {
        error: error instanceof Error ? error.message : String(error),
        duration,
      });

      throw error;
    }
  }

  private parseHeaders(headers: Headers): Record<string, string> {
    const headerObj: Record<string, string> = {};
    headers.forEach((value: string, key: string) => {
      headerObj[key] = value;
    });
    return headerObj;
  }

  // Convenience methods
  public async get<T = any>(
    url: string,
    headers?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ url, method: "GET", headers });
  }

  public async post<T = any>(
    url: string,
    body?: any,
    headers?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ url, method: "POST", body, headers });
  }

  public async put<T = any>(
    url: string,
    body?: any,
    headers?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ url, method: "PUT", body, headers });
  }

  public async delete<T = any>(
    url: string,
    headers?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ url, method: "DELETE", headers });
  }

  public async patch<T = any>(
    url: string,
    body?: any,
    headers?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ url, method: "PATCH", body, headers });
  }

  // Batch requests with performance tracking
  public async batchRequests<T = any>(
    requests: ApiRequestConfig[]
  ): Promise<ApiResponse<T>[]> {
    const batchStartTime = Date.now();

    try {
      const promises = requests.map((config) => this.request<T>(config));
      const results = await Promise.allSettled(promises);

      const batchDuration = Date.now() - batchStartTime;
      const successCount = results.filter(
        (r) => r.status === "fulfilled"
      ).length;

      performanceMonitor.recordMetric("api_batch_request", batchDuration, {
        totalRequests: requests.length,
        successCount,
        failureCount: requests.length - successCount,
      });

      return results.map((result) => {
        if (result.status === "fulfilled") {
          return result.value;
        } else {
          throw result.reason;
        }
      });
    } catch (error) {
      const batchDuration = Date.now() - batchStartTime;
      performanceMonitor.recordMetric(
        "api_batch_request_failed",
        batchDuration,
        {
          totalRequests: requests.length,
          error: error instanceof Error ? error.message : String(error),
        }
      );
      throw error;
    }
  }

  // Request retry with exponential backoff
  public async requestWithRetry<T = any>(
    config: ApiRequestConfig,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<ApiResponse<T>> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.request<T>(config);
      } catch (error) {
        lastError = error as Error;

        if (attempt === maxRetries) {
          break;
        }

        // Don't retry on client errors (4xx)
        if (
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
        ) {
          break;
        }

        const delay = baseDelay * Math.pow(2, attempt);
        logger.debug(
          `API retry attempt ${attempt + 1}/${maxRetries + 1} after ${delay}ms`
        );

        await new Promise<void>((resolve) =>
          setTimeout(() => resolve(), delay)
        );
      }
    }

    throw lastError ?? new Error("Request failed");
  }
}

export class ApiError extends Error {
  public status: number;
  public statusText: string;
  public data: any;
  public duration: number;

  constructor(status: number, statusText: string, data: any, duration: number) {
    super(`API Error: ${status} ${statusText}`);
    this.name = "ApiError";
    this.status = status;
    this.statusText = statusText;
    this.data = data;
    this.duration = duration;
  }
}

// Default instance
export const apiClient = new PerformanceApiClient(
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000/api"
);
