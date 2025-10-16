/**
 * Integration hook that bridges legacy search context with TanStack Query
 * Provides seamless integration between existing search functionality and new query-based pagination
 */

import { useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearch } from "@/contexts/search-context";
import { usePropertySearch } from "@/hooks/use-property-search";
import { queryKeys } from "@/lib/query-keys";
import { SearchFilters, Property } from "@/types";

export interface SearchIntegrationOptions {
  enableAutoSync?: boolean;
  enableCacheInvalidation?: boolean;
  syncDirection?: "legacy-to-query" | "query-to-legacy" | "bidirectional";
}

/**
 * Hook that integrates legacy search context with TanStack Query
 */
export function useSearchIntegration(options: SearchIntegrationOptions = {}) {
  const {
    enableAutoSync = true,
    enableCacheInvalidation = true,
    syncDirection = "bidirectional",
  } = options;

  const queryClient = useQueryClient();
  const searchContext = useSearch();

  // Sync legacy search results with TanStack Query cache
  const syncLegacyToQuery = useCallback(
    (
      filters: SearchFilters,
      results: Property[],
      totalCount: number,
      page: number = 1
    ) => {
      const queryKey = queryKeys.paginatedProperties.list(
        filters,
        page,
        results.length
      );

      queryClient.setQueryData(queryKey, {
        data: results,
        count: totalCount,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / results.length),
          pageSize: results.length,
          totalCount,
          hasNextPage: results.length < totalCount,
          hasPreviousPage: page > 1,
        },
      });
    },
    [queryClient]
  );

  // Sync TanStack Query results with legacy search context
  const syncQueryToLegacy = useCallback(
    (queryResults: Property[], totalCount: number) => {
      searchContext.syncWithQueryCache(queryResults, totalCount);
    },
    [searchContext]
  );

  // Invalidate TanStack Query cache when legacy search changes
  const invalidateQueryCache = useCallback(() => {
    if (enableCacheInvalidation) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.paginatedProperties.all,
      });
      searchContext.invalidateQueryCache();
    }
  }, [queryClient, searchContext, enableCacheInvalidation]);

  // Enhanced search function that uses TanStack Query
  const searchWithQuery = useCallback(
    async (filters: SearchFilters, page: number = 1, limit: number = 9) => {
      // Use TanStack Query for the search
      const queryKey = queryKeys.paginatedProperties.list(filters, page, limit);

      try {
        const result = await queryClient.fetchQuery({
          queryKey,
          queryFn: async () => {
            const { searchProperties } = await import(
              "@/lib/property-search-api"
            );
            return searchProperties({ filters, page, limit });
          },
          staleTime: 5 * 60 * 1000,
        });

        // Sync with legacy context if bidirectional sync is enabled
        if (
          syncDirection === "query-to-legacy" ||
          syncDirection === "bidirectional"
        ) {
          syncQueryToLegacy(result.data, result.count || 0);
        }

        return result;
      } catch (error) {
        console.error("Search with query failed:", error);
        throw error;
      }
    },
    [queryClient, syncDirection, syncQueryToLegacy]
  );

  // Enhanced filter update that invalidates cache appropriately
  const updateFiltersWithInvalidation = useCallback(
    (newFilters: Partial<SearchFilters>) => {
      const currentFilters = searchContext.state.filters;

      // Check for significant changes that require cache invalidation
      const significantFields = [
        "location",
        "checkIn",
        "checkOut",
        "minPrice",
        "maxPrice",
        "propertyTypes",
        "guests",
        "bedrooms",
        "bathrooms",
        "essentials",
      ];

      const hasSignificantChange = significantFields.some((field) => {
        const oldValue = (currentFilters as Record<string, unknown>)[field];
        const newValue = (newFilters as Record<string, unknown>)[field];

        // Handle array comparisons
        if (Array.isArray(oldValue) && Array.isArray(newValue)) {
          return (
            JSON.stringify(oldValue.sort()) !== JSON.stringify(newValue.sort())
          );
        }

        return oldValue !== newValue;
      });

      // Update filters in legacy context
      searchContext.updateFilters(newFilters);

      // Invalidate cache if there are significant changes
      if (hasSignificantChange) {
        invalidateQueryCache();
      }
    },
    [searchContext, invalidateQueryCache]
  );

  // Auto-sync legacy search results to TanStack Query cache
  useEffect(() => {
    if (!enableAutoSync || syncDirection === "query-to-legacy") return;

    const { results, filters } = searchContext.state;

    if (results.length > 0) {
      syncLegacyToQuery(filters, results, results.length);
    }
  }, [
    searchContext.state.results,
    searchContext.state.filters,
    enableAutoSync,
    syncDirection,
    syncLegacyToQuery,
  ]);

  // Prefetch related searches based on current filters
  const prefetchRelatedSearches = useCallback(
    async (
      baseFilters: SearchFilters,
      variations: Partial<SearchFilters>[] = []
    ) => {
      const prefetchPromises = variations.map((variation) => {
        const combinedFilters = { ...baseFilters, ...variation };
        const queryKey = queryKeys.paginatedProperties.list(
          combinedFilters,
          1,
          9
        );

        return queryClient.prefetchQuery({
          queryKey,
          queryFn: async () => {
            const { searchProperties } = await import(
              "@/lib/property-search-api"
            );
            return searchProperties({
              filters: combinedFilters,
              page: 1,
              limit: 9,
            });
          },
          staleTime: 5 * 60 * 1000,
        });
      });

      await Promise.all(prefetchPromises);
    },
    [queryClient]
  );

  // Get cache statistics for debugging
  const getCacheInfo = useCallback(() => {
    const cache = queryClient.getQueryCache();
    const searchQueries = cache.findAll({
      queryKey: queryKeys.paginatedProperties.all,
    });

    return {
      totalCachedQueries: searchQueries.length,
      cachedProperties: searchQueries.reduce((total, query) => {
        const data = query.state.data as { data?: unknown[] };
        return total + (data?.data?.length || 0);
      }, 0),
      cacheKeys: searchQueries.map((query) => query.queryKey),
    };
  }, [queryClient]);

  return {
    // Core integration functions
    searchWithQuery,
    updateFiltersWithInvalidation,
    invalidateQueryCache,

    // Sync functions
    syncLegacyToQuery,
    syncQueryToLegacy,

    // Performance functions
    prefetchRelatedSearches,

    // Debugging
    getCacheInfo,

    // Legacy context access
    legacySearch: searchContext,
  };
}

/**
 * Hook for managing search state transitions between legacy and query-based approaches
 */
export function useSearchStateManager() {
  const queryClient = useQueryClient();
  const searchContext = useSearch();

  // Migrate from legacy search to query-based search
  const migrateToQuerySearch = useCallback(
    (filters: SearchFilters, page: number = 1, limit: number = 9) => {
      // Clear legacy results
      searchContext.clearResults();

      // Return search configuration instead of calling hook
      return {
        filters,
        page,
        limit,
        searchType: "query-based",
      };
    },
    [searchContext]
  );

  // Fallback to legacy search if query fails
  const fallbackToLegacySearch = useCallback(
    async (filters: SearchFilters) => {
      console.warn("Falling back to legacy search due to query failure");
      await searchContext.search(filters);
    },
    [searchContext]
  );

  // Check if query cache has data for given filters
  const hasQueryCacheData = useCallback(
    (filters: SearchFilters, page: number = 1, limit: number = 9) => {
      const queryKey = queryKeys.paginatedProperties.list(filters, page, limit);
      const cachedData = queryClient.getQueryData(queryKey);
      return !!cachedData;
    },
    [queryClient]
  );

  return {
    migrateToQuerySearch,
    fallbackToLegacySearch,
    hasQueryCacheData,
  };
}
