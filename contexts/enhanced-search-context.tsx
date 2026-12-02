/**
 * Enhanced Search Context with TanStack Query Integration
 * Combines existing search functionality with TanStack Query for improved caching and state management
 */

"use client";

import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearch } from "@/contexts/search-context";
import {
  usePropertySearch,
  useSearchCacheManager,
  useOptimisticSearch,
} from "@/hooks/use-property-search";
import { queryKeys } from "@/lib/query-keys";
import { SearchFilters, Property } from "@/types";

// Enhanced context interface that extends the base search context
interface EnhancedSearchContextType {
  // TanStack Query integration
  useQuerySearch: (
    filters: SearchFilters,
    page?: number,
    limit?: number
  ) => ReturnType<typeof usePropertySearch>;

  // Cache management
  prefetchNextPage: (
    filters: SearchFilters,
    currentPage: number,
    limit?: number
  ) => void;
  prefetchPreviousPage: (
    filters: SearchFilters,
    currentPage: number,
    limit?: number
  ) => void;
  prefetchAroundPage: (
    filters: SearchFilters,
    currentPage: number,
    limit?: number,
    range?: number
  ) => Promise<void>;
  invalidateSearchCache: () => void;
  clearSearchCache: () => void;

  // Optimistic updates
  updatePropertyInCache: (
    propertyId: string,
    updater: (property: Property) => Property
  ) => void;
  removePropertyFromCache: (propertyId: string) => void;

  // Cache statistics and management
  getCacheStats: () => {
    totalCachedPages: number;
    totalProperties: number;
    estimatedMemoryKB: number;
    estimatedMemoryMB: number;
    uniqueFilterCombinations: number;
    averagePagesPerFilter: number;
  };
  cleanupOldCache: (maxAge?: number) => void;

  // Query client access for advanced operations
  queryClient: ReturnType<typeof useQueryClient>;

  // Integration helpers
  syncWithLegacySearch: (filters: SearchFilters) => void;
  invalidateOnFilterChange: (newFilters: Partial<SearchFilters>) => void;
}

// Create the enhanced context
const EnhancedSearchContext = createContext<EnhancedSearchContextType | null>(
  null
);

// Provider component
export function EnhancedSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const searchContext = useSearch();
  const cacheManager = useSearchCacheManager();
  const optimisticSearch = useOptimisticSearch();

  // Wrapper for usePropertySearch hook to integrate with context
  const _createQuerySearch = useCallback(
    (filters: SearchFilters, page: number = 1, limit: number = 9) => {
      // Return search configuration instead of calling hook
      return {
        filters,
        page,
        limit,
        options: {
          enabled: true,
          staleTime: 5 * 60 * 1000, // 5 minutes
          gcTime: 10 * 60 * 1000, // 10 minutes
        },
      };
    },
    []
  );

  // Prefetch next page
  const prefetchNextPage = useCallback(
    (filters: SearchFilters, currentPage: number, limit: number = 9) => {
      queryClient.prefetchQuery({
        queryKey: queryKeys.paginatedProperties.list(
          filters,
          currentPage + 1,
          limit
        ),
        queryFn: async () => {
          const { searchProperties } = await import(
            "@/lib/property-search-api"
          );
          return searchProperties({ filters, page: currentPage + 1, limit });
        },
        staleTime: 5 * 60 * 1000,
      });
    },
    [queryClient]
  );

  // Prefetch previous page
  const prefetchPreviousPage = useCallback(
    (filters: SearchFilters, currentPage: number, limit: number = 9) => {
      if (currentPage > 1) {
        queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(
            filters,
            currentPage - 1,
            limit
          ),
          queryFn: async () => {
            const { searchProperties } = await import(
              "@/lib/property-search-api"
            );
            return searchProperties({ filters, page: currentPage - 1, limit });
          },
          staleTime: 5 * 60 * 1000,
        });
      }
    },
    [queryClient]
  );

  // Prefetch pages around current page
  const prefetchAroundPage = useCallback(
    async (
      filters: SearchFilters,
      currentPage: number,
      limit: number = 9,
      range: number = 1
    ) => {
      await cacheManager.prefetchAroundPage(filters, currentPage, limit, range);
    },
    [cacheManager]
  );

  // Invalidate all search cache
  const invalidateSearchCache = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.paginatedProperties.all,
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.search.all,
    });
  }, [queryClient]);

  // Clear all search cache
  const clearSearchCache = useCallback(() => {
    queryClient.removeQueries({
      queryKey: queryKeys.paginatedProperties.all,
    });
    queryClient.removeQueries({
      queryKey: queryKeys.search.all,
    });
  }, [queryClient]);

  // Sync with legacy search context
  const syncWithLegacySearch = useCallback(
    (filters: SearchFilters) => {
      // Update the legacy search context filters to keep them in sync
      searchContext.updateFilters(filters);
    },
    [searchContext]
  );

  // Invalidate cache when filters change significantly
  const invalidateOnFilterChange = useCallback(
    (newFilters: Partial<SearchFilters>) => {
      const currentFilters = searchContext.state.filters;

      // Check if this is a significant filter change that should invalidate cache
      const significantChanges = [
        "location",
        "checkIn",
        "checkOut",
        "minPrice",
        "maxPrice",
        "propertyTypes",
        "guests",
        "bedrooms",
        "bathrooms",
      ];

      const hasSignificantChange = significantChanges.some((key) => {
        const oldValue = (currentFilters as any)[key];
        const newValue = (newFilters as any)[key];
        return oldValue !== newValue;
      });

      if (hasSignificantChange) {
        // Invalidate search cache but keep property details cache
        queryClient.invalidateQueries({
          queryKey: queryKeys.paginatedProperties.all,
        });
      }

      // Always sync with legacy context
      syncWithLegacySearch({ ...currentFilters, ...newFilters });
    },
    [searchContext.state.filters, queryClient, syncWithLegacySearch]
  );

  // Auto-cleanup old cache entries periodically
  useEffect(() => {
    const cleanup = () => {
      cacheManager.cleanupOldCache(30 * 60 * 1000); // 30 minutes
    };

    // Run cleanup every 10 minutes
    const interval = setInterval(cleanup, 10 * 60 * 1000);

    return () => clearInterval(interval);
  }, [cacheManager]);

  // Sync TanStack Query cache with legacy search results when they change
  useEffect(() => {
    const { results, filters } = searchContext.state;

    if (results.length > 0) {
      // Update TanStack Query cache with legacy search results for consistency
      const queryKey = queryKeys.paginatedProperties.list(
        filters,
        1,
        results.length
      );

      queryClient.setQueryData(queryKey, {
        data: results,
        count: results.length,
        pagination: {
          currentPage: 1,
          totalPages: 1,
          pageSize: results.length,
          totalCount: results.length,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });
    }
  }, [searchContext.state.results, searchContext.state.filters, queryClient]);

  // Context value
  const contextValue: EnhancedSearchContextType = useMemo(
    () => ({
      // TanStack Query integration
      useQuerySearch: usePropertySearch,

      // Cache management
      prefetchNextPage,
      prefetchPreviousPage,
      prefetchAroundPage,
      invalidateSearchCache,
      clearSearchCache,

      // Optimistic updates
      updatePropertyInCache: optimisticSearch.updatePropertyInCache,
      removePropertyFromCache: optimisticSearch.removePropertyFromCache,

      // Cache statistics
      getCacheStats: cacheManager.getCacheStats,
      cleanupOldCache: cacheManager.cleanupOldCache,

      // Query client access
      queryClient,

      // Integration helpers
      syncWithLegacySearch,
      invalidateOnFilterChange,
    }),
    [
      usePropertySearch,
      prefetchNextPage,
      prefetchPreviousPage,
      prefetchAroundPage,
      invalidateSearchCache,
      clearSearchCache,
      optimisticSearch.updatePropertyInCache,
      optimisticSearch.removePropertyFromCache,
      cacheManager.getCacheStats,
      cacheManager.cleanupOldCache,
      queryClient,
      syncWithLegacySearch,
      invalidateOnFilterChange,
    ]
  );

  return (
    <EnhancedSearchContext.Provider value={contextValue}>
      {children}
    </EnhancedSearchContext.Provider>
  );
}

// Hook to use enhanced search context
export function useEnhancedSearch() {
  const context = useContext(EnhancedSearchContext);
  if (!context) {
    throw new Error(
      "useEnhancedSearch must be used within an EnhancedSearchProvider"
    );
  }
  return context;
}

// Combined hook that provides both legacy and enhanced search functionality
export function useCombinedSearch() {
  const legacySearch = useSearch();
  const enhancedSearch = useEnhancedSearch();

  return {
    // Legacy search functionality
    legacy: legacySearch,

    // Enhanced TanStack Query functionality
    enhanced: enhancedSearch,

    // Convenience methods that work with both
    search: async (filters?: Partial<SearchFilters>) => {
      // Use legacy search for backward compatibility
      await legacySearch.search(filters);

      // Invalidate TanStack Query cache to ensure consistency
      if (filters) {
        enhancedSearch.invalidateOnFilterChange(filters);
      }
    },

    updateFilters: (filters: Partial<SearchFilters>) => {
      // Update both contexts
      legacySearch.updateFilters(filters);
      enhancedSearch.invalidateOnFilterChange(filters);
    },

    // Unified state access
    filters: legacySearch.state.filters,
    isLoading: legacySearch.isLoading,
    hasError: legacySearch.hasError,
    results: legacySearch.state.results,
  };
}
