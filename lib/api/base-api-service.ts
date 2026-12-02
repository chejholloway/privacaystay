/**
 * Base API Service for TanStack Query integration
 * Provides standardized error handling, request/response transformation, and common functionality
 */

import { supabase } from "@/lib/supabase";

// Minimal shapes for Supabase-style errors
interface SupabaseErrorShape {
  message?: string;
  status?: number;
  code?: string;
  details?: unknown;
}

interface ErrorResponseData {
  error?: string;
  message?: string;
  code?: string;
  details?: Record<string, unknown>;
}

// Base API Error class
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = "APIError";
  }

  static fromSupabaseError(error: unknown): APIError {
    const supabaseError = error as SupabaseErrorShape;
    return new APIError(
      supabaseError.message || "An error occurred",
      supabaseError.status || 500,
      supabaseError.code,
      supabaseError.details
    );
  }

  static fromFetchError(error: unknown, response?: Response): APIError {
    if (response) {
      const fetchError = error as { message?: string };
      return new APIError(
        fetchError.message || "Request failed",
        response.status,
        undefined,
        { url: response.url, statusText: response.statusText }
      );
    }

    // Network error
    return new APIError(
      "Network error - please check your connection",
      0,
      "NETWORK_ERROR"
    );
  }
}

// Request configuration interface
export interface RequestConfig {
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
  requireAuth?: boolean;
}

// Response wrapper interface
export interface APIResponse<T = unknown> {
  data: T;
  status: number;
  message?: string;
  meta?: {
    timestamp: string;
    requestId?: string;
    executionTime?: number;
  };
}

// Pagination interface
export interface PaginatedResponse<T = unknown> extends APIResponse<T[]> {
  pagination: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

/**
 * Base API Service class with common functionality
 */
export abstract class BaseAPIService {
  protected static readonly DEFAULT_TIMEOUT = 30000; // 30 seconds
  protected static readonly DEFAULT_RETRIES = 3;

  /**
   * Get current user session for authentication
   */
  protected static async getCurrentSession() {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error) {
      throw APIError.fromSupabaseError(error);
    }
    return session;
  }

  /**
   * Get authentication headers
   */
  protected static async getAuthHeaders(): Promise<Record<string, string>> {
    const session = await this.getCurrentSession();
    if (!session?.access_token) {
      throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
    }

    return {
      Authorization: `Bearer ${session.access_token}`,
    };
  }

  /**
   * Make HTTP request with standardized error handling
   */
  protected static async makeRequest<T>(
    url: string,
    options: RequestInit & RequestConfig = {}
  ): Promise<APIResponse<T>> {
    const {
      headers = {},
      timeout = this.DEFAULT_TIMEOUT,
      requireAuth = false,
      ...fetchOptions
    } = options;

    const startTime = Date.now();
    const method = fetchOptions.method || "GET";

    try {
      // Apply request interceptor
      const { url: interceptedUrl, options: interceptedOptions } =
        await this.requestInterceptor(url, {
          ...fetchOptions,
          headers,
          timeout,
          requireAuth,
        });

      // Prepare headers
      const requestHeaders: Record<string, string> = {
        "Content-Type": "application/json",
      };

      // Add custom headers
      Object.assign(requestHeaders, interceptedOptions.headers || {});

      // Add authentication if required
      if (requireAuth) {
        const authHeaders = await this.getAuthHeaders();
        Object.assign(requestHeaders, authHeaders);
      }

      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(interceptedUrl, {
        ...interceptedOptions,
        headers: requestHeaders,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorData: ErrorResponseData = {};
        try {
          errorData = await response.json();
        } catch {
          // Response is not JSON
        }

        const apiError = new APIError(
          errorData.error ||
            errorData.message ||
            `Request failed with status ${response.status}`,
          response.status,
          errorData.code,
          { ...errorData.details, executionTime: Date.now() - startTime }
        );

        return await this.errorInterceptor(apiError, startTime, url, method);
      }

      const data = await response.json();

      const apiResponse: APIResponse<T> = {
        data,
        status: response.status,
        message: data.message,
        meta: {
          timestamp: new Date().toISOString(),
          executionTime: Date.now() - startTime,
        },
      };

      // Apply response interceptor
      return await this.responseInterceptor(
        apiResponse,
        startTime,
        url,
        method
      );
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        const timeoutError = new APIError("Request timeout", 408, "TIMEOUT");
        return await this.errorInterceptor(
          timeoutError,
          startTime,
          url,
          method
        );
      }

      return await this.errorInterceptor(
        error as Error,
        startTime,
        url,
        method
      );
    }
  }

  /**
   * Make Supabase query with standardized error handling
   */
  protected static async makeSupabaseQuery<T>(
    queryBuilder: PromiseLike<{ data: T | null; error: unknown }>,
    options: { requireAuth?: boolean; operation?: string } = {}
  ): Promise<APIResponse<T>> {
    const { requireAuth = false, operation = "supabase_query" } = options;
    const startTime = Date.now();

    try {
      if (requireAuth) {
        const session = await this.getCurrentSession();
        if (!session) {
          throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
        }
      }

      const { data, error } = await queryBuilder;

      if (error) {
        const apiError = APIError.fromSupabaseError(error);
        await this.errorInterceptor(apiError, startTime, operation, "SUPABASE");
        return Promise.reject(apiError); // This will never be reached but satisfies TypeScript
      }

      const apiResponse: APIResponse<T> = {
        data: data as T,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
          executionTime: Date.now() - startTime,
        },
      };

      // Apply response interceptor
      return await this.responseInterceptor(
        apiResponse,
        startTime,
        operation,
        "SUPABASE"
      );
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }

      const supabaseError = APIError.fromSupabaseError(error);
      await this.errorInterceptor(
        supabaseError,
        startTime,
        operation,
        "SUPABASE"
      );
      return Promise.reject(supabaseError); // This will never be reached but satisfies TypeScript
    }
  }

  /**
   * Transform paginated response
   */
  protected static transformPaginatedResponse<T>(
    data: T[],
    totalCount: number,
    page: number,
    limit: number,
    executionTime?: number
  ): PaginatedResponse<T> {
    const totalPages = Math.ceil(totalCount / limit);

    return {
      data,
      status: 200,
      pagination: {
        currentPage: page,
        totalPages,
        pageSize: limit,
        totalCount,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      meta: {
        timestamp: new Date().toISOString(),
        executionTime,
      },
    };
  }

  /**
   * Validate pagination parameters
   */
  protected static validatePagination(page: number, limit: number): void {
    if (page < 1) {
      throw new APIError("Page must be greater than 0", 400, "INVALID_PAGE");
    }

    if (limit < 1 || limit > 100) {
      throw new APIError(
        "Limit must be between 1 and 100",
        400,
        "INVALID_LIMIT"
      );
    }
  }

  /**
   * Retry mechanism for failed requests
   */
  protected static async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = this.DEFAULT_RETRIES,
    delay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        // Don't retry on client errors (4xx) except 429 (rate limit)
        if (
          error instanceof APIError &&
          error.status >= 400 &&
          error.status < 500 &&
          error.status !== 429
        ) {
          throw error;
        }

        if (attempt === maxRetries) {
          break;
        }

        // Exponential backoff
        const backoffDelay = delay * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, backoffDelay));
      }
    }

    throw lastError!;
  }

  /**
   * Request interceptor for authentication and logging
   */
  protected static async requestInterceptor(
    url: string,
    options: RequestInit & RequestConfig
  ): Promise<{ url: string; options: RequestInit & RequestConfig }> {
    // Log request start
    // Debug: `API Request: ${options.method || "GET"} ${url}`

    // Add request ID for tracking
    const requestId = this.generateRequestId();
    const headers: Record<string, string> = {
      "X-Request-ID": requestId,
    };

    // Add existing headers
    if (options.headers) {
      Object.assign(headers, options.headers);
    }

    return {
      url,
      options: {
        ...options,
        headers,
      },
    };
  }

  /**
   * Response interceptor for logging and error handling
   */
  protected static async responseInterceptor<T>(
    response: APIResponse<T>,
    requestStart: number,
    url: string,
    method: string
  ): Promise<APIResponse<T>> {
    const duration = Date.now() - requestStart;

    // Log successful response
    this.logRequest(method, url, duration, response.status);

    // Add performance metrics
    if (response.meta) {
      response.meta.executionTime = duration;
    }

    return response;
  }

  /**
   * Error interceptor for standardized error handling
   */
  protected static async errorInterceptor(
    error: Error,
    requestStart: number,
    url: string,
    method: string
  ): Promise<never> {
    const duration = Date.now() - requestStart;

    // Log error
    this.logRequest(method, url, duration, 0, error);

    // Transform error if needed
    if (error instanceof APIError) {
      throw error;
    }

    throw APIError.fromFetchError(error);
  }

  /**
   * Log API request for debugging and monitoring
   */
  protected static logRequest(
    method: string,
    url: string,
    duration: number,
    status: number,
    error?: Error
  ): void {
    const _logData = {
      method,
      url,
      duration,
      status,
      timestamp: new Date().toISOString(),
      error: error?.message,
    };

    if (error) {
      // Error: "API Request Failed:", logData
    } else if (process.env.NODE_ENV === "development") {
      // Debug: "API Request:", logData
    }
  }

  /**
   * Generate unique request ID for tracking
   */
  protected static generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
