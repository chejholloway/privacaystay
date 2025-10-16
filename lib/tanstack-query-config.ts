/**
 * TanStack Query Configuration
 * Central configuration file for all TanStack Query settings
 */

import { QueryClient } from '@tanstack/react-query';
import { queryKeys } from './query-keys';
import { queryConfigs, createQueryClient } from './query-client';
import { QueryErrorHandler, errorConfigs } from './query-error-handler';

/**
 * Global TanStack Query configuration
 */
export const tanstackQueryConfig = {
  // Query keys factory
  queryKeys,
  
  // Query configurations for different data types
  queryConfigs,
  
  // Error handling configurations
  errorConfigs,
  
  // Error handler utilities
  errorHandler: QueryErrorHandler,
  
  // Create configured QueryClient
  createClient: createQueryClient,
} as const;

/**
 * Default query options for different scenarios
 */
export const defaultQueryOptions = {
  // User-specific data that needs to be fresh
  userCritical: {
    ...queryConfigs.userSpecific,
    ...errorConfigs.critical,
  },
  
  // Property search results with caching
  propertySearch: {
    ...queryConfigs.searchResults,
    ...errorConfigs.standard,
  },
  
  // Property details with longer cache
  propertyDetails: {
    ...queryConfigs.propertyDetails,
    ...errorConfigs.standard,
  },
  
  // Real-time data with frequent updates
  realTimeData: {
    ...queryConfigs.realtime,
    ...errorConfigs.critical,
  },
  
  // Static configuration data
  staticConfig: {
    ...queryConfigs.staticData,
    ...errorConfigs.background,
  },
} as const;

/**
 * Cache invalidation strategies
 */
export const cacheInvalidationStrategies = {
  /**
   * Invalidate all property-related queries
   */
  invalidateProperties: (queryClient: QueryClient) => {
    return queryClient.invalidateQueries({
      queryKey: queryKeys.properties.all,
    });
  },
  
  /**
   * Invalidate specific property data
   */
  invalidateProperty: (queryClient: QueryClient, propertyId: string) => {
    return Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.properties.detail(propertyId),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.byProperty(propertyId),
      }),
    ]);
  },
  
  /**
   * Invalidate user-specific data
   */
  invalidateUserData: (queryClient: QueryClient, userId: string) => {
    return Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.profile(userId),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.favorites(userId),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.bookings(userId),
      }),
    ]);
  },
  
  /**
   * Invalidate booking-related data
   */
  invalidateBookingData: (queryClient: QueryClient, bookingId?: string) => {
    if (bookingId) {
      return queryClient.invalidateQueries({
        queryKey: queryKeys.bookings.detail(bookingId),
      });
    }
    return queryClient.invalidateQueries({
      queryKey: queryKeys.bookings.all,
    });
  },
  
  /**
   * Invalidate search results
   */
  invalidateSearchResults: (queryClient: QueryClient) => {
    return queryClient.invalidateQueries({
      queryKey: queryKeys.properties.lists(),
    });
  },
  
  /**
   * Clear all cache data (nuclear option)
   */
  clearAllCache: (queryClient: QueryClient) => {
    return queryClient.clear();
  },
} as const;

/**
 * Prefetching strategies for improved performance
 */
export const prefetchingStrategies = {
  /**
   * Prefetch property details when hovering over property cards
   */
  prefetchPropertyDetails: (queryClient: QueryClient, propertyId: string) => {
    return queryClient.prefetchQuery({
      queryKey: queryKeys.properties.detail(propertyId),
      queryFn: () => {
        // This would be implemented with actual API call
        throw new Error('Property API service not implemented yet');
      },
      ...defaultQueryOptions.propertyDetails,
    });
  },
  
  /**
   * Prefetch next page of search results
   */
  prefetchNextSearchPage: (
    queryClient: QueryClient,
    filters: any,
    currentPage: number,
    limit: number
  ) => {
    const nextPage = currentPage + 1;
    return queryClient.prefetchQuery({
      queryKey: queryKeys.properties.list(filters, nextPage, limit),
      queryFn: () => {
        // This would be implemented with actual API call
        throw new Error('Property search API service not implemented yet');
      },
      ...defaultQueryOptions.propertySearch,
    });
  },
  
  /**
   * Prefetch user favorites on login
   */
  prefetchUserFavorites: (queryClient: QueryClient, userId: string) => {
    return queryClient.prefetchQuery({
      queryKey: queryKeys.users.favorites(userId),
      queryFn: () => {
        // This would be implemented with actual API call
        throw new Error('Favorites API service not implemented yet');
      },
      ...defaultQueryOptions.userCritical,
    });
  },
} as const;

/**
 * Optimistic update helpers
 */
export const optimisticUpdateHelpers = {
  /**
   * Optimistically update favorite status
   */
  updateFavoriteStatus: (
    queryClient: QueryClient,
    userId: string,
    propertyId: string,
    isFavorite: boolean
  ) => {
    queryClient.setQueryData(
      queryKeys.users.favorites(userId),
      (oldFavorites: string[] = []) => {
        if (isFavorite) {
          return [...oldFavorites, propertyId];
        } else {
          return oldFavorites.filter(id => id !== propertyId);
        }
      }
    );
  },
  
  /**
   * Optimistically update booking status
   */
  updateBookingStatus: (
    queryClient: QueryClient,
    bookingId: string,
    newStatus: string
  ) => {
    queryClient.setQueryData(
      queryKeys.bookings.detail(bookingId),
      (oldBooking: any) => {
        if (!oldBooking) {return oldBooking;}
        return {
          ...oldBooking,
          status: newStatus,
          updated_at: new Date().toISOString(),
        };
      }
    );
  },
} as const;

/**
 * Development utilities
 */
export const devUtils = {
  /**
   * Log current cache state (development only)
   */
  logCacheState: (queryClient: QueryClient) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('TanStack Query Cache State:', {
        queries: queryClient.getQueryCache().getAll(),
        mutations: queryClient.getMutationCache().getAll(),
      });
    }
  },
  
  /**
   * Clear specific query from cache (development only)
   */
  clearQuery: (queryClient: QueryClient, queryKey: readonly unknown[]) => {
    if (process.env.NODE_ENV === 'development') {
      queryClient.removeQueries({ queryKey });
      console.log('Cleared query:', queryKey);
    }
  },
  
  /**
   * Force refetch all queries (development only)
   */
  refetchAll: (queryClient: QueryClient) => {
    if (process.env.NODE_ENV === 'development') {
      return queryClient.refetchQueries();
    }
    return Promise.resolve();
  },
} as const;

/**
 * Export the complete configuration
 */
export default tanstackQueryConfig;