/**
 * Hook that provides seamless integration between legacy search context and TanStack Query
 * This is the main integration point that components should use
 */

import { useCallback, useMemo } from "react";
import { useSearch } from "@/contexts/search-context";
import { useEnhancedSearch } from "@/contexts/enhanced-search-context";
import { useSearchIntegration } from "@/hooks/use-search-integration";
import { Property, SavedSearch, SearchFilters } from "@/types";

export interface SearchContextIntegrationOptions {
  preferQuerySearch?: boolean;
  enableAutoSync?: boolean;
  fallbackToLegacy?: boolean;
}

/**
 * Main integration hook that provides unified access to both search contexts
 */
export function useSearchContextIntegration(
  options: SearchContextIntegrationOptions = {}
) {
  const {
    preferQuerySearch = true,
    enableAutoSync = true,
    fallbackToLegacy = true,
  } = options;

  const legacySearch = useSearch();
  const enhancedSearch = useEnhancedSearch();
  const integration = useSearchIntegration({
    enableAutoSync,
    syncDirection: "bidirectional",
  });

  // Current search state (unified from both contexts)
  const searchState = useMemo(
    () => ({
      filters: legacySearch.state.filters,
      results: legacySearch.state.results,
      loading: legacySearch.isLoading,
      error: legacySearch.state.error,
      totalCount: legacySearch.state.results.length,
      hasMore: legacySearch.canLoadMore,
    }),
    [legacySearch.state, legacySearch.isLoading, legacySearch.canLoadMore]
  );

  // Unified search function that uses the best available method
  const search = useCallback(
    async (
      filters?: Partial<SearchFilters>,
      options?: { page?: number; limit?: number; useQuery?: boolean }
    ) => {
      const {
        page = 1,
        limit = 9,
        useQuery = preferQuerySearch,
      } = options || {};
      const searchFilters = filters
        ? { ...searchState.filters, ...filters }
        : searchState.filters;

      try {
        if (useQuery) {
          // Use TanStack Query for search
          const result = await integration.searchWithQuery(
            searchFilters,
            page,
            limit
          );
          return result;
        } else {
          // Use legacy search
          await legacySearch.search(filters);
          return {
            data: legacySearch.state.results,
            count: legacySearch.state.results.length,
            pagination: {
              currentPage: 1,
              totalPages: 1,
              pageSize: legacySearch.state.results.length,
              totalCount: legacySearch.state.results.length,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          };
        }
      } catch (error) {
        if (fallbackToLegacy && useQuery) {
          console.warn(
            "Query search failed, falling back to legacy search:",
            error
          );
          await legacySearch.search(filters);
          return {
            data: legacySearch.state.results,
            count: legacySearch.state.results.length,
          };
        }
        throw error;
      }
    },
    [
      searchState.filters,
      preferQuerySearch,
      integration,
      legacySearch,
      fallbackToLegacy,
    ]
  );

  // Unified filter update function
  const updateFilters = useCallback(
    (filters: Partial<SearchFilters>) => {
      integration.updateFiltersWithInvalidation(filters);
    },
    [integration]
  );

  // Get paginated search hook for a specific page
  const usePaginatedSearch = useCallback(
    (page: number = 1, limit: number = 9, customFilters?: SearchFilters) => {
      const filters = customFilters || searchState.filters;
      // Return search configuration instead of calling hook
      return {
        filters,
        page,
        limit,
        options: {
          enabled: true,
          staleTime: 5 * 60 * 1000,
        },
      };
    },
    [searchState.filters]
  );

  // Prefetch next page
  const prefetchNextPage = useCallback(
    (currentPage: number, limit: number = 9) => {
      enhancedSearch.prefetchNextPage(searchState.filters, currentPage, limit);
    },
    [enhancedSearch, searchState.filters]
  );

  // Prefetch previous page
  const prefetchPreviousPage = useCallback(
    (currentPage: number, limit: number = 9) => {
      enhancedSearch.prefetchPreviousPage(
        searchState.filters,
        currentPage,
        limit
      );
    },
    [enhancedSearch, searchState.filters]
  );

  // Clear all search data
  const clearSearch = useCallback(() => {
    legacySearch.clearResults();
    enhancedSearch.clearSearchCache();
  }, [legacySearch, enhancedSearch]);

  // Reset to default state
  const resetSearch = useCallback(() => {
    legacySearch.resetFilters();
    enhancedSearch.clearSearchCache();
  }, [legacySearch, enhancedSearch]);

  // Favorite management with optimistic updates
  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      // Check if property is currently favorited
      const isFavorited = legacySearch.state.favorites.includes(propertyId);

      // Optimistic update - add/remove from favorites list
      enhancedSearch.updatePropertyInCache(
        propertyId,
        (property) =>
          ({
            ...property,
            // Add a temporary flag to track favorite status in cache
            _isFavorited: !isFavorited,
          }) as Property
      );

      try {
        // Perform actual favorite toggle
        await legacySearch.toggleFavorite(propertyId);
      } catch (error) {
        // Revert optimistic update on error
        enhancedSearch.updatePropertyInCache(
          propertyId,
          (property) =>
            ({
              ...property,
              _isFavorited: isFavorited, // Revert to original state
            }) as Property
        );
        throw error;
      }
    },
    [enhancedSearch, legacySearch]
  );

  // Save search with both contexts
  const saveSearch = useCallback(
    async (name: string, filters?: SearchFilters) => {
      await legacySearch.saveSearch(name, filters);
      // Invalidate cache to ensure saved searches are fresh
      enhancedSearch.invalidateSearchCache();
    },
    [legacySearch, enhancedSearch]
  );

  // Apply saved search
  const applySavedSearch = useCallback(
    (savedSearch: SavedSearch) => {
      legacySearch.applySavedSearch(savedSearch);
      enhancedSearch.invalidateSearchCache();
    },
    [legacySearch, enhancedSearch]
  );

  // Get cache information for debugging
  const getCacheInfo = useCallback(() => {
    return {
      legacy: {
        resultsCount: legacySearch.state.results.length,
        isLoading: legacySearch.isLoading,
        hasError: legacySearch.hasError,
      },
      query: enhancedSearch.getCacheStats(),
      integration: integration.getCacheInfo(),
    };
  }, [legacySearch, enhancedSearch, integration]);

  return {
    // Unified state
    state: searchState,

    // Search operations
    search,
    updateFilters,
    clearSearch,
    resetSearch,

    // Pagination
    usePaginatedSearch,
    prefetchNextPage,
    prefetchPreviousPage,

    // User actions
    toggleFavorite,
    saveSearch,
    applySavedSearch,

    // Legacy context access (for backward compatibility)
    legacy: legacySearch,

    // Enhanced context access (for advanced features)
    enhanced: enhancedSearch,

    // Debugging
    getCacheInfo,

    // Integration utilities
    integration,
  };
}

/**
 * Simplified hook for components that just need basic search functionality
 */
export function useSimpleSearch() {
  const integration = useSearchContextIntegration({
    preferQuerySearch: true,
    enableAutoSync: true,
    fallbackToLegacy: true,
  });

  return {
    filters: integration.state.filters,
    results: integration.state.results,
    loading: integration.state.loading,
    error: integration.state.error,

    search: integration.search,
    updateFilters: integration.updateFilters,
    toggleFavorite: integration.toggleFavorite,

    // Pagination helpers
    usePaginatedSearch: integration.usePaginatedSearch,
  };
}

/**
 * Hook for components that need advanced query features
 */
export function useAdvancedSearch() {
  const integration = useSearchContextIntegration({
    preferQuerySearch: true,
    enableAutoSync: true,
    fallbackToLegacy: false, // Don't fallback for advanced usage
  });

  return {
    ...integration,

    // Additional advanced features
    prefetchAroundPage: integration.enhanced.prefetchAroundPage,
    updatePropertyInCache: integration.enhanced.updatePropertyInCache,
    removePropertyFromCache: integration.enhanced.removePropertyFromCache,
    queryClient: integration.enhanced.queryClient,
  };
}
