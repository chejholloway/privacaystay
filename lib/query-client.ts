/**
 * Enhanced QueryClient configuration optimized for vacation rental app
 * Provides intelligent defaults for caching, retries, and performance
 */

import { QueryClient, DefaultOptions } from '@tanstack/react-query';

/**
 * Configuration constants for different types of data
 */
export const QUERY_STALE_TIMES = {
  // Fast-changing data (availability, booking status)
  REALTIME: 30 * 1000, // 30 seconds
  
  // Moderately changing data (property details, user profiles)
  STANDARD: 5 * 60 * 1000, // 5 minutes
  
  // Slow-changing data (property amenities, location data)
  STABLE: 30 * 60 * 1000, // 30 minutes
  
  // Static data (system config, terms of service)
  STATIC: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export const QUERY_GC_TIMES = {
  // Short-lived cache for search results
  SHORT: 5 * 60 * 1000, // 5 minutes
  
  // Standard cache for most data
  STANDARD: 10 * 60 * 1000, // 10 minutes
  
  // Long-lived cache for user data
  LONG: 30 * 60 * 1000, // 30 minutes
  
  // Extended cache for static data
  EXTENDED: 60 * 60 * 1000, // 1 hour
} as const;

/**
 * Retry configuration for different error types
 */
export const retryConfig = {
  // Standard retry for most queries
  standard: (failureCount: number, error: Error): boolean => {
    // Don't retry on 4xx errors (client errors)
    if ('status' in error && typeof error.status === 'number') {
      if (error.status >= 400 && error.status < 500) {
        return false;
      }
    }
    
    // Retry up to 3 times for other errors
    return failureCount < 3;
  },
  
  // Aggressive retry for critical data
  critical: (failureCount: number, error: Error): boolean => {
    // Don't retry on authentication errors
    if ('status' in error && error.status === 401) {
      return false;
    }
    
    // Retry up to 5 times for critical data
    return failureCount < 5;
  },
  
  // No retry for non-essential data
  none: false,
} as const;

/**
 * Default options optimized for vacation rental app
 */
const defaultOptions: DefaultOptions = {
  queries: {
    // Default stale time - data is considered fresh for 5 minutes
    staleTime: QUERY_STALE_TIMES.STANDARD,
    
    // Garbage collection time - keep unused data for 10 minutes
    gcTime: QUERY_GC_TIMES.STANDARD,
    
    // Retry configuration
    retry: retryConfig.standard,
    
    // Retry delay with exponential backoff
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    
    // Refetch on window focus for fresh data
    refetchOnWindowFocus: true,
    
    // Refetch on reconnect to sync data
    refetchOnReconnect: true,
    
    // Don't refetch on mount if data is fresh
    refetchOnMount: true,
    
    // Network mode - online first, then cache
    networkMode: 'online',
  },
  
  mutations: {
    // Retry mutations up to 2 times
    retry: 2,
    
    // Retry delay for mutations
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    
    // Network mode for mutations
    networkMode: 'online',
  },
};

/**
 * Create and configure QueryClient instance
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions,
    
    // Global error handler
    mutationCache: undefined, // Will be set up in error boundary
    queryCache: undefined, // Will be set up in error boundary
  });
}

/**
 * Singleton QueryClient instance
 */
let queryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (!queryClient) {
    queryClient = createQueryClient();
  }
  return queryClient;
}

/**
 * Query configuration presets for different data types
 */
export const queryConfigs = {
  // Real-time data (availability, booking status)
  realtime: {
    staleTime: QUERY_STALE_TIMES.REALTIME,
    gcTime: QUERY_GC_TIMES.SHORT,
    refetchInterval: 30000, // Refetch every 30 seconds
    retry: retryConfig.critical,
  },
  
  // User-specific data (profile, favorites, bookings)
  userSpecific: {
    staleTime: QUERY_STALE_TIMES.STANDARD,
    gcTime: QUERY_GC_TIMES.LONG,
    retry: retryConfig.critical,
    refetchOnWindowFocus: true,
  },
  
  // Search results and listings
  searchResults: {
    staleTime: QUERY_STALE_TIMES.STANDARD,
    gcTime: QUERY_GC_TIMES.SHORT,
    retry: retryConfig.standard,
    keepPreviousData: true, // For smooth pagination
  },
  
  // Property details and static content
  propertyDetails: {
    staleTime: QUERY_STALE_TIMES.STABLE,
    gcTime: QUERY_GC_TIMES.STANDARD,
    retry: retryConfig.standard,
  },
  
  // Static configuration data
  staticData: {
    staleTime: QUERY_STALE_TIMES.STATIC,
    gcTime: QUERY_GC_TIMES.EXTENDED,
    retry: retryConfig.none,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  },
  
  // Background data (analytics, reports)
  background: {
    staleTime: QUERY_STALE_TIMES.STABLE,
    gcTime: QUERY_GC_TIMES.STANDARD,
    retry: retryConfig.none,
    refetchOnWindowFocus: false,
  },
} as const;

/**
 * Utility function to merge query configs
 */
export function mergeQueryConfig<T extends Record<string, any>>(
  baseConfig: T,
  overrides: Partial<T>
): T {
  return { ...baseConfig, ...overrides };
}