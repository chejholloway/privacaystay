/**
 * Query Error Handler Utilities
 * Centralized error handling for TanStack Query operations
 */

import { QueryKey } from '@tanstack/react-query';

export interface QueryError extends Error {
  status?: number;
  statusText?: string;
  code?: string;
}

/**
 * Error classification utilities
 */
export class QueryErrorHandler {
  /**
   * Determine if an error is retryable
   */
  static isRetryableError(error: QueryError): boolean {
    // Network errors are retryable
    if (error.name === 'NetworkError' || error.name === 'TypeError') {
      return true;
    }
    
    // Server errors (5xx) are retryable
    if (error.status && error.status >= 500) {
      return true;
    }
    
    // Timeout errors are retryable
    if (error.name === 'TimeoutError' || error.code === 'TIMEOUT') {
      return true;
    }
    
    // Client errors (4xx) are generally not retryable
    if (error.status && error.status >= 400 && error.status < 500) {
      return false;
    }
    
    // Unknown errors - be conservative and retry
    return true;
  }
  
  /**
   * Get user-friendly error message
   */
  static getUserFriendlyMessage(error: QueryError): string {
    // Network errors
    if (error.name === 'NetworkError' || !navigator.onLine) {
      return 'Please check your internet connection and try again.';
    }
    
    // Server errors
    if (error.status && error.status >= 500) {
      return 'Our servers are experiencing issues. Please try again in a few moments.';
    }
    
    // Authentication errors
    if (error.status === 401) {
      return 'Please log in to access this content.';
    }
    
    // Authorization errors
    if (error.status === 403) {
      return 'You do not have permission to access this content.';
    }
    
    // Not found errors
    if (error.status === 404) {
      return 'The requested content could not be found.';
    }
    
    // Rate limiting
    if (error.status === 429) {
      return 'Too many requests. Please wait a moment before trying again.';
    }
    
    // Validation errors
    if (error.status === 422) {
      return 'Please check your input and try again.';
    }
    
    // Generic error
    return 'An unexpected error occurred. Please try again.';
  }
  
  /**
   * Handle query errors with appropriate logging and user feedback
   */
  static handleQueryError(error: QueryError, queryKey: QueryKey): void {
    // Log error with context
    console.error('Query Error:', {
      error: error.message,
      status: error.status,
      queryKey,
      timestamp: new Date().toISOString(),
    });
    
    // In production, send to error tracking service
    if (process.env.NODE_ENV === 'production') {
      // TODO: Integrate with error tracking service
      // Example: Sentry.captureException(error, { tags: { queryKey: JSON.stringify(queryKey) } });
    }
  }
  
  /**
   * Handle mutation errors with rollback support
   */
  static handleMutationError(
    error: QueryError, 
    variables: any, 
    context: any,
    mutationKey?: string[]
  ): void {
    // Log mutation error
    console.error('Mutation Error:', {
      error: error.message,
      status: error.status,
      mutationKey,
      variables,
      timestamp: new Date().toISOString(),
    });
    
    // In production, send to error tracking service
    if (process.env.NODE_ENV === 'production') {
      // TODO: Integrate with error tracking service
    }
  }
  
  /**
   * Create retry configuration based on error type
   */
  static createRetryConfig(maxRetries: number = 3) {
    return (failureCount: number, error: QueryError): boolean => {
      // Don't retry if we've exceeded max attempts
      if (failureCount >= maxRetries) {
        return false;
      }
      
      // Use error classification to determine retry
      return this.isRetryableError(error);
    };
  }
  
  /**
   * Create retry delay with exponential backoff
   */
  static createRetryDelay(baseDelay: number = 1000, maxDelay: number = 30000) {
    return (attemptIndex: number): number => {
      const delay = baseDelay * Math.pow(2, attemptIndex);
      return Math.min(delay, maxDelay);
    };
  }
  
  /**
   * Check if error requires authentication
   */
  static requiresAuthentication(error: QueryError): boolean {
    return error.status === 401;
  }
  
  /**
   * Check if error is a network connectivity issue
   */
  static isNetworkError(error: QueryError): boolean {
    return error.name === 'NetworkError' || 
           error.name === 'TypeError' || 
           !navigator.onLine;
  }
  
  /**
   * Check if error is a server issue
   */
  static isServerError(error: QueryError): boolean {
    return Boolean(error.status && error.status >= 500);
  }
  
  /**
   * Check if error is a client issue
   */
  static isClientError(error: QueryError): boolean {
    return Boolean(error.status && error.status >= 400 && error.status < 500);
  }
}

/**
 * Error boundary helpers
 */
export const errorBoundaryHelpers = {
  /**
   * Create error info for error boundaries
   */
  createErrorInfo: (error: QueryError, queryKey?: QueryKey) => ({
    componentStack: queryKey ? `Query: ${JSON.stringify(queryKey)}` : 'Unknown Query',
    errorBoundary: true,
  }),
  
  /**
   * Determine if error should trigger error boundary
   */
  shouldTriggerBoundary: (error: QueryError): boolean => {
    // Critical errors that should trigger error boundary
    return QueryErrorHandler.isServerError(error) || 
           QueryErrorHandler.isNetworkError(error) ||
           error.name === 'ChunkLoadError'; // Code splitting errors
  },
};

/**
 * Query-specific error configurations
 */
export const errorConfigs = {
  // Critical user data - aggressive retry
  critical: {
    retry: QueryErrorHandler.createRetryConfig(5),
    retryDelay: QueryErrorHandler.createRetryDelay(1000, 10000),
  },
  
  // Standard data - normal retry
  standard: {
    retry: QueryErrorHandler.createRetryConfig(3),
    retryDelay: QueryErrorHandler.createRetryDelay(1000, 30000),
  },
  
  // Background data - minimal retry
  background: {
    retry: QueryErrorHandler.createRetryConfig(1),
    retryDelay: QueryErrorHandler.createRetryDelay(2000, 10000),
  },
  
  // Real-time data - no retry (will be handled by subscriptions)
  realtime: {
    retry: false,
    retryDelay: 0,
  },
} as const;