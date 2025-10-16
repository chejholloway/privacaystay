/**
 * TanStack Query hooks for property search with pagination
 * Provides caching, prefetching, and state management for property searches
 */

import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useState, useEffect, useMemo, useCallback } from 'react';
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

  // Intelligent prefetching for adjacent pages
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

  // Auto-prefetch adjacent pages when query succeeds
  useEffect(() => {
    if (query.isSuccess && query.data) {
      // Prefetch next page if available
      if (query.data.pagination.hasNextPage) {
        const timer = setTimeout(() => {
          prefetchNextPage();
        }, 1000); // Delay to avoid overwhelming the server
        
        return () => clearTimeout(timer);
      }
    }
    return undefined;
  }, [query.isSuccess, query.data?.pagination.hasNextPage]);

  // Prefetch property details on hover (to be used by components)
  const prefetchPropertyDetails = (propertyId: string) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.properties.detail(propertyId),
      queryFn: async () => {
        // This would use the property details API
        const response = await fetch(`/api/properties/${propertyId}`);
        if (!response.ok) throw new Error('Failed to fetch property details');
        return response.json();
      },
      staleTime: 10 * 60 * 1000, // 10 minutes for property details
    });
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
    prefetchPropertyDetails,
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
 * Enhanced hook for search suggestions with intelligent debouncing and caching
 */
export function useSearchSuggestions(
  query: string,
  options: { 
    enabled?: boolean; 
    debounceMs?: number;
    maxSuggestions?: number;
    includeRecent?: boolean;
  } = {}
) {
  const { 
    enabled = true, 
    debounceMs = 300,
    maxSuggestions = 8,
    includeRecent = true 
  } = options;
  
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load recent searches from localStorage (only on client)
  useEffect(() => {
    if (includeRecent && typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('recent-search-queries');
        if (saved) {
          setRecentSearches(JSON.parse(saved));
        }
      } catch (error) {
        console.warn('Failed to load recent searches:', error);
      }
    }
  }, [includeRecent]);

  // Intelligent debouncing - shorter delay for longer queries
  useEffect(() => {
    const adaptiveDelay = query.length > 4 ? debounceMs * 0.7 : debounceMs;
    
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, adaptiveDelay);

    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  // Main suggestions query
  const suggestionsQuery = useQuery({
    queryKey: queryKeys.search.suggestions(debouncedQuery),
    queryFn: async () => {
      const { getSearchSuggestions } = await import('@/lib/property-search-api');
      const suggestions = await getSearchSuggestions(debouncedQuery);
      
      // Save successful queries to recent searches
      if (suggestions.length > 0 && debouncedQuery.length >= 2) {
        const updated = [debouncedQuery, ...recentSearches.filter(s => s !== debouncedQuery)]
          .slice(0, 10); // Keep last 10
        setRecentSearches(updated);
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('recent-search-queries', JSON.stringify(updated));
        }
      }
      
      return suggestions.slice(0, maxSuggestions);
    },
    enabled: enabled && debouncedQuery.length >= 2,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: false, // Don't retry suggestions
    refetchOnWindowFocus: false,
  });

  // Combine API suggestions with recent searches
  const combinedSuggestions = useMemo(() => {
    const apiSuggestions = suggestionsQuery.data || [];
    
    if (!includeRecent || debouncedQuery.length < 2) {
      return apiSuggestions;
    }

    // Filter recent searches that match current query
    const matchingRecent = recentSearches
      .filter(recent => 
        recent.toLowerCase().includes(debouncedQuery.toLowerCase()) &&
        !apiSuggestions.includes(recent)
      )
      .slice(0, Math.max(0, maxSuggestions - apiSuggestions.length));

    return [...apiSuggestions, ...matchingRecent];
  }, [suggestionsQuery.data, recentSearches, debouncedQuery, includeRecent, maxSuggestions]);

  // Clear recent searches
  const clearRecentSearches = () => {
    setRecentSearches([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('recent-search-queries');
    }
  };

  return {
    ...suggestionsQuery,
    data: combinedSuggestions,
    suggestions: combinedSuggestions,
    recentSearches,
    clearRecentSearches,
    isDebouncing: query !== debouncedQuery,
    debouncedQuery,
  };
}

/**
 * Hook for managing search cache and prefetching with memory optimization
 */
export function useSearchCacheManager() {
  const queryClient = useQueryClient();

  // Prefetch multiple pages around current page with intelligent batching
  const prefetchAroundPage = async (
    filters: SearchFilters,
    currentPage: number,
    limit: number = 9,
    range: number = 1
  ) => {
    const prefetchPromises: Promise<void>[] = [];
    const maxConcurrentPrefetches = 3; // Limit concurrent requests

    // Calculate pages to prefetch
    const pagesToPrefetch: number[] = [];
    
    // Add previous pages
    for (let i = Math.max(1, currentPage - range); i < currentPage; i++) {
      pagesToPrefetch.push(i);
    }
    
    // Add next pages
    for (let i = currentPage + 1; i <= currentPage + range; i++) {
      pagesToPrefetch.push(i);
    }

    // Batch prefetch requests to avoid overwhelming the server
    for (let i = 0; i < pagesToPrefetch.length; i += maxConcurrentPrefetches) {
      const batch = pagesToPrefetch.slice(i, i + maxConcurrentPrefetches);
      
      const batchPromises = batch.map(pageNum => 
        queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(filters, pageNum, limit),
          queryFn: () => prefetchSearchPage(filters, pageNum, limit),
          staleTime: 5 * 60 * 1000,
        })
      );

      await Promise.all(batchPromises);
      
      // Small delay between batches to be server-friendly
      if (i + maxConcurrentPrefetches < pagesToPrefetch.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  };

  // Enhanced cache statistics with memory usage estimation
  const getCacheStats = () => {
    const cache = queryClient.getQueryCache();
    const searchQueries = cache.findAll({
      queryKey: queryKeys.paginatedProperties.all,
    });

    let totalProperties = 0;
    let estimatedMemoryKB = 0;
    const cacheByFilters = new Map<string, number>();

    searchQueries.forEach(query => {
      const data = query.state.data as PaginatedSearchResponse | undefined;
      if (data?.data) {
        totalProperties += data.data.length;
        
        // Rough estimation: each property ~2KB in memory
        estimatedMemoryKB += data.data.length * 2;
        
        // Group by filter hash for analysis
        const filterHash = JSON.stringify(query.queryKey[1]);
        cacheByFilters.set(filterHash, (cacheByFilters.get(filterHash) || 0) + 1);
      }
    });

    return {
      totalCachedPages: searchQueries.length,
      totalProperties,
      estimatedMemoryKB,
      estimatedMemoryMB: Math.round(estimatedMemoryKB / 1024 * 100) / 100,
      uniqueFilterCombinations: cacheByFilters.size,
      averagePagesPerFilter: cacheByFilters.size > 0 ? 
        Math.round(searchQueries.length / cacheByFilters.size * 100) / 100 : 0,
    };
  };

  // Intelligent cache cleanup with LRU strategy
  const cleanupOldCache = (maxAge: number = 30 * 60 * 1000, maxEntries: number = 50) => {
    const now = Date.now();
    const cache = queryClient.getQueryCache();
    const searchQueries = cache.findAll({
      queryKey: queryKeys.paginatedProperties.all,
    });

    // Sort by last access time (LRU)
    const sortedQueries = searchQueries.sort((a, b) => {
      const aTime = a.state.dataUpdatedAt;
      const bTime = b.state.dataUpdatedAt;
      return aTime - bTime; // Oldest first
    });

    let removedCount = 0;

    sortedQueries.forEach((query, index) => {
      const lastAccessTime = query.state.dataUpdatedAt;
      const isExpired = lastAccessTime < now - maxAge;
      const isOverLimit = index >= maxEntries;

      if (isExpired || isOverLimit) {
        queryClient.removeQueries({
          queryKey: query.queryKey,
        });
        removedCount++;
      }
    });

    return {
      removedEntries: removedCount,
      remainingEntries: searchQueries.length - removedCount,
    };
  };

  // Memory pressure detection and automatic cleanup
  const handleMemoryPressure = () => {
    const stats = getCacheStats();
    const memoryThresholdMB = 50; // 50MB threshold
    
    if (stats.estimatedMemoryMB > memoryThresholdMB) {
      console.warn(`Search cache memory usage (${stats.estimatedMemoryMB}MB) exceeds threshold. Cleaning up...`);
      
      // Aggressive cleanup when memory pressure is detected
      const result = cleanupOldCache(15 * 60 * 1000, 25); // 15 minutes, max 25 entries
      
      console.log(`Cache cleanup completed. Removed ${result.removedEntries} entries.`);
      return result;
    }
    
    return null;
  };

  // Prefetch related searches based on current filters
  const prefetchRelatedSearches = async (currentFilters: SearchFilters) => {
    const relatedFilters: Partial<SearchFilters>[] = [];

    // Suggest nearby price ranges
    if (currentFilters.minPrice !== undefined || currentFilters.maxPrice !== undefined) {
      const currentMin = currentFilters.minPrice || 0;
      const currentMax = currentFilters.maxPrice || 1000;
      const range = currentMax - currentMin;
      
      // Lower price range
      if (currentMin > 50) {
        relatedFilters.push({
          ...currentFilters,
          minPrice: Math.max(0, currentMin - range * 0.5),
          maxPrice: currentMin + range * 0.2,
        });
      }
      
      // Higher price range
      relatedFilters.push({
        ...currentFilters,
        minPrice: currentMax - range * 0.2,
        maxPrice: currentMax + range * 0.5,
      });
    }

    // Suggest different guest counts
    if (currentFilters.guests && currentFilters.guests < 6) {
      relatedFilters.push({
        ...currentFilters,
        guests: currentFilters.guests + 1,
        adults: (currentFilters.adults || 1) + 1,
      });
    }

    // Prefetch first page of related searches
    const prefetchPromises = relatedFilters.slice(0, 2).map(filters => 
      queryClient.prefetchQuery({
        queryKey: queryKeys.paginatedProperties.list(filters as SearchFilters, 1, 9),
        queryFn: () => prefetchSearchPage(filters as SearchFilters, 1, 9),
        staleTime: 5 * 60 * 1000,
      })
    );

    await Promise.all(prefetchPromises);
  };

  // Auto-cleanup on component mount (only on client)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Initial cleanup after a delay
    const initialTimer = setTimeout(() => {
      try {
        handleMemoryPressure();
      } catch (error) {
        console.warn('Error during initial memory pressure check:', error);
      }
    }, 2000);
    
    // Set up periodic cleanup
    const cleanupInterval = setInterval(() => {
      try {
        handleMemoryPressure();
      } catch (error) {
        console.warn('Error during periodic memory pressure check:', error);
      }
    }, 5 * 60 * 1000); // Every 5 minutes

    return () => {
      clearTimeout(initialTimer);
      clearInterval(cleanupInterval);
    };
  }, []);

  return {
    prefetchAroundPage,
    prefetchRelatedSearches,
    getCacheStats,
    cleanupOldCache,
    handleMemoryPressure,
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
/**
 
* Hook for advanced search cache management with memory optimization
 */
export function useAdvancedSearchCache() {
  const queryClient = useQueryClient();
  const [cacheManager] = useState(() => {
    const { createSearchCacheManager } = require('@/lib/search-cache-management');
    return createSearchCacheManager(queryClient);
  });

  // Get real-time cache analytics
  const getCacheAnalytics = useCallback(() => {
    return cacheManager.getCacheAnalytics();
  }, [cacheManager]);

  // Perform intelligent cache cleanup
  const performCacheCleanup = useCallback((options?: {
    maxAge?: number;
    maxEntries?: number;
    forceCleanup?: boolean;
  }) => {
    return cacheManager.performCacheCleanup(options);
  }, [cacheManager]);

  // Prefetch with advanced strategy
  const prefetchWithStrategy = useCallback(async (
    filters: SearchFilters,
    currentPage: number,
    limit: number = 9,
    strategy?: {
      maxConcurrentRequests?: number;
      delayBetweenBatches?: number;
      maxPrefetchRange?: number;
      enableRelatedSearches?: boolean;
    }
  ) => {
    return cacheManager.prefetchSearchPages(filters, currentPage, limit, strategy);
  }, [cacheManager]);

  // Invalidate related cache entries
  const invalidateRelatedCache = useCallback((options: {
    propertyId?: string;
    location?: string;
    filters?: Partial<SearchFilters>;
  }) => {
    return cacheManager.invalidateRelatedCache(options);
  }, [cacheManager]);

  // Get cached search without triggering a request
  const getCachedSearch = useCallback((
    filters: SearchFilters,
    page: number,
    limit: number
  ) => {
    return cacheManager.getCachedSearch(filters, page, limit);
  }, [cacheManager]);

  // Warm up cache with popular searches
  const warmupCache = useCallback(async (popularFilters: SearchFilters[]) => {
    return cacheManager.warmupCache(popularFilters);
  }, [cacheManager]);

  // Auto-cleanup on memory pressure (only on client)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const handleMemoryPressure = () => {
      try {
        const analytics = getCacheAnalytics();
        if (analytics.estimatedMemoryMB > 50) {
          console.warn(`Cache memory usage (${analytics.estimatedMemoryMB}MB) exceeds threshold. Performing cleanup...`);
          const result = performCacheCleanup({ forceCleanup: true });
          console.log(`Cleanup completed. Freed ${result.freedMemoryMB}MB, removed ${result.removedEntries} entries.`);
        }
      } catch (error) {
        console.warn('Error during memory pressure check:', error);
      }
    };

    // Check memory pressure every 5 minutes
    const interval = setInterval(handleMemoryPressure, 5 * 60 * 1000);
    
    // Initial check after a delay to ensure everything is initialized
    const initialTimer = setTimeout(handleMemoryPressure, 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(initialTimer);
    };
  }, [getCacheAnalytics, performCacheCleanup]);

  return {
    getCacheAnalytics,
    performCacheCleanup,
    prefetchWithStrategy,
    invalidateRelatedCache,
    getCachedSearch,
    warmupCache,
    cacheManager,
  };
}

/**
 * Hook for search performance monitoring
 */
export function useSearchPerformanceMonitor() {
  const [metrics, setMetrics] = useState({
    averageSearchTime: 0,
    cacheHitRate: 0,
    totalSearches: 0,
    failedSearches: 0,
  });

  const recordSearchMetric = useCallback((
    searchTime: number,
    wasFromCache: boolean,
    wasSuccessful: boolean
  ) => {
    setMetrics(prev => {
      const newTotal = prev.totalSearches + 1;
      const newFailed = prev.failedSearches + (wasSuccessful ? 0 : 1);
      const newAverage = (prev.averageSearchTime * prev.totalSearches + searchTime) / newTotal;
      
      // Simple cache hit rate calculation (this would be more sophisticated in production)
      const newHitRate = wasFromCache ? 
        (prev.cacheHitRate * prev.totalSearches + 1) / newTotal :
        (prev.cacheHitRate * prev.totalSearches) / newTotal;

      return {
        averageSearchTime: Math.round(newAverage),
        cacheHitRate: Math.round(newHitRate * 100) / 100,
        totalSearches: newTotal,
        failedSearches: newFailed,
      };
    });
  }, []);

  const getPerformanceReport = useCallback(() => {
    return {
      ...metrics,
      successRate: metrics.totalSearches > 0 ? 
        Math.round(((metrics.totalSearches - metrics.failedSearches) / metrics.totalSearches) * 100) / 100 : 0,
    };
  }, [metrics]);

  return {
    metrics,
    recordSearchMetric,
    getPerformanceReport,
  };
}