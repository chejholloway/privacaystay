/**
 * TanStack Query hooks for property search with pagination
 * Provides caching, prefetching, and state management for property searches
 */

import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { 
  searchProperties, 
  prefetchSearchPage,
  PaginatedSearchResponse,
  validateSearchParams,
  SearchAPIError
} from '@/lib/property-search-api';
import { SearchFilters, Property } from '@/types';

// Hook options interface
export interface UsePropertySearchOptions {
  enabled?: boolean;
  staleTime?: number;
  gcTime?: number;
  placeholderData?: typeof keepPreviousData;
  refetchOnWindowFocus?: boolean;
}

/**
 * Main hook for paginated property search with TanStack Query
 */
export function usePropertySearch(
  filters: SearchFilters,
  page: number = 1,
  limit: number = 9,
  options: UsePropertySearchOptions = {}
) {
  const queryClient = useQueryClient();

  // Validate parameters
  const validation = validateSearchParams({ filters, page, limit });
  
  const query = useQuery({
    queryKey: queryKeys.paginatedProperties.list(filters, page, limit),
    queryFn: async () => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Fetching properties:', { filters, page, limit });
      }
      const result = await searchProperties({ filters, page, limit });
      if (process.env.NODE_ENV === 'development') {
        console.log('Search result:', result);
      }
      return result;
    },
    enabled: validation.isValid && (options.enabled ?? true),
    staleTime: options.staleTime ?? 5 * 60 * 1000, // 5 minutes
    gcTime: options.gcTime ?? 10 * 60 * 1000, // 10 minutes
    placeholderData: options.placeholderData ?? keepPreviousData,
    refetchOnWindowFocus: options.refetchOnWindowFocus ?? false,
    retry: (failureCount, error) => {
      // Don't retry on validation errors or 4xx errors
      if (error instanceof SearchAPIError && error.status >= 400 && error.status < 500) {
        return false;
      }
      return failureCount < 3;
    },
  });

  // Prefetch next page when current query is successful
  const prefetchNextPage = () => {
    if (query.data?.pagination.hasNextPage) {
      queryClient.prefetchQuery({
        queryKey: queryKeys.paginatedProperties.list(filters, page + 1, limit),
        queryFn: () => prefetchSearchPage(filters, page + 1, limit),
        staleTime: 5 * 60 * 1000,
      });
    }
  };

  // Prefetch previous page
  const prefetchPreviousPage = () => {
    if (query.data?.pagination.hasPreviousPage) {
      queryClient.prefetchQuery({
        queryKey: queryKeys.paginatedProperties.list(filters, page - 1, limit),
        queryFn: () => prefetchSearchPage(filters, page - 1, limit),
        staleTime: 5 * 60 * 1000,
      });
    }
  };

  // Invalidate all search results (useful when filters change)
  const invalidateSearch = () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.paginatedProperties.lists(),
    });
  };

  // Clear all search cache
  const clearSearchCache = () => {
    queryClient.removeQueries({
      queryKey: queryKeys.paginatedProperties.all,
    });
  };

  // Get cached data for a specific page without triggering a request
  const getCachedPage = (targetPage: number) => {
    return queryClient.getQueryData(
      queryKeys.paginatedProperties.list(filters, targetPage, limit)
    ) as PaginatedSearchResponse | undefined;
  };

  return {
    // Query state
    ...query,
    
    // Validation
    isValidParams: validation.isValid,
    paramErrors: validation.errors,
    
    // Pagination helpers
    prefetchNextPage,
    prefetchPreviousPage,
    invalidateSearch,
    clearSearchCache,
    getCachedPage,
    
    // Computed properties
    properties: query.data?.data || [],
    pagination: query.data?.pagination,
    totalCount: query.data?.count || 0,
    hasNextPage: query.data?.pagination.hasNextPage || false,
    hasPreviousPage: query.data?.pagination.hasPreviousPage || false,
    currentPage: page,
    
    // Enhanced error handling
    isSearchError: query.error instanceof SearchAPIError,
    searchError: query.error instanceof SearchAPIError ? query.error : null,
  };
}

/**
 * Hook for search suggestions with debouncing
 */
export function useSearchSuggestions(
  query: string,
  options: { enabled?: boolean; debounceMs?: number } = {}
) {
  const { enabled = true, debounceMs = 300 } = options;

  return useQuery({
    queryKey: queryKeys.search.suggestions(query),
    queryFn: async () => {
      const { getSearchSuggestions } = await import('@/lib/property-search-api');
      return getSearchSuggestions(query);
    },
    enabled: enabled && query.length >= 2,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
  });
}

/**
 * Hook for managing search cache and prefetching
 */
export function useSearchCacheManager() {
  const queryClient = useQueryClient();

  // Prefetch multiple pages around current page
  const prefetchAroundPage = async (
    filters: SearchFilters,
    currentPage: number,
    limit: number = 9,
    range: number = 1
  ) => {
    const prefetchPromises: Promise<void>[] = [];

    // Prefetch previous pages
    for (let i = Math.max(1, currentPage - range); i < currentPage; i++) {
      prefetchPromises.push(
        queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(filters, i, limit),
          queryFn: () => prefetchSearchPage(filters, i, limit),
          staleTime: 5 * 60 * 1000,
        })
      );
    }

    // Prefetch next pages
    for (let i = currentPage + 1; i <= currentPage + range; i++) {
      prefetchPromises.push(
        queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(filters, i, limit),
          queryFn: () => prefetchSearchPage(filters, i, limit),
          staleTime: 5 * 60 * 1000,
        })
      );
    }

    await Promise.all(prefetchPromises);
  };

  // Get cache statistics
  const getCacheStats = () => {
    const cache = queryClient.getQueryCache();
    const searchQueries = cache.findAll({
      queryKey: queryKeys.paginatedProperties.all,
    });

    return {
      totalCachedPages: searchQueries.length,
      cacheSize: searchQueries.reduce((size, query) => {
        const data = query.state.data as PaginatedSearchResponse | undefined;
        return size + (data?.data.length || 0);
      }, 0),
    };
  };

  // Clean up old cache entries
  const cleanupOldCache = (maxAge: number = 30 * 60 * 1000) => {
    const now = Date.now();
    queryClient.getQueryCache().findAll({
      queryKey: queryKeys.paginatedProperties.all,
    }).forEach(query => {
      if (query.state.dataUpdatedAt < now - maxAge) {
        queryClient.removeQueries({
          queryKey: query.queryKey,
        });
      }
    });
  };

  return {
    prefetchAroundPage,
    getCacheStats,
    cleanupOldCache,
  };
}

/**
 * Hook for optimistic search updates
 */
export function useOptimisticSearch() {
  const queryClient = useQueryClient();

  // Optimistically update search results (e.g., when favoriting a property)
  const updatePropertyInCache = (
    propertyId: string,
    updater: (property: Property) => Property
  ) => {
    // Update all cached search results that contain this property
    queryClient.getQueryCache().findAll({
      queryKey: queryKeys.paginatedProperties.all,
    }).forEach(query => {
      const data = query.state.data as PaginatedSearchResponse | undefined;
      if (data?.data) {
        const updatedData = {
          ...data,
          data: data.data.map(property => 
            property.id === propertyId ? updater(property) : property
          ),
        };
        
        queryClient.setQueryData(query.queryKey, updatedData);
      }
    });

    // Also update legacy search context if available
    try {
      const { useSearch } = require('@/contexts/search-context');
      const searchContext = useSearch();
      
      if (searchContext?.state?.results) {
        const updatedResults = searchContext.state.results.map((property: Property) =>
          property.id === propertyId ? updater(property) : property
        );
        searchContext.syncWithQueryCache(updatedResults, updatedResults.length);
      }
    } catch {
      // Legacy context not available, continue with query-only update
    }
  };

  // Optimistically remove property from cache (e.g., when property becomes unavailable)
  const removePropertyFromCache = (propertyId: string) => {
    queryClient.getQueryCache().findAll({
      queryKey: queryKeys.paginatedProperties.all,
    }).forEach(query => {
      const data = query.state.data as PaginatedSearchResponse | undefined;
      if (data?.data) {
        const updatedData = {
          ...data,
          data: data.data.filter(property => property.id !== propertyId),
          count: Math.max(0, (data.count || 0) - 1),
        };
        
        queryClient.setQueryData(query.queryKey, updatedData);
      }
    });

    // Also update legacy search context if available
    try {
      const { useSearch } = require('@/contexts/search-context');
      const searchContext = useSearch();
      
      if (searchContext?.state?.results) {
        const updatedResults = searchContext.state.results.filter(
          (property: Property) => property.id !== propertyId
        );
        searchContext.syncWithQueryCache(updatedResults, updatedResults.length);
      }
    } catch {
      // Legacy context not available, continue with query-only update
    }
  };

  // Sync favorites with both query cache and legacy context
  const syncFavoriteUpdate = (propertyId: string, isFavorited: boolean) => {
    updatePropertyInCache(propertyId, (property: Property) => ({
      ...property,
      // Use a temporary flag since Property interface doesn't have is_favorited
      _isFavorited: isFavorited,
    } as Property & { _isFavorited: boolean }));
  };

  return {
    updatePropertyInCache,
    removePropertyFromCache,
    syncFavoriteUpdate,
  };
}