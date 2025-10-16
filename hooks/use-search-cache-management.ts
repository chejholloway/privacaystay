"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { queryKeys } from "@/lib/query-keys";
import { SearchFilters } from "@/types";
import { searchProperties } from "@/lib/property-search-api";

// Cache management configuration
const CACHE_CONFIG = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  gcTime: 10 * 60 * 1000, // 10 minutes
  prefetchStaleTime: 2 * 60 * 1000, // 2 minutes for prefetched data
  maxCacheSize: 50, // Maximum number of cached search results
};

// Hook for advanced cache management and prefetching
export function useSearchCacheManagement() {
  const queryClient = useQueryClient();

  // Prefetch multiple pages around current page
  const prefetchAdjacentPages = useCallback(
    (filters: SearchFilters, currentPage: number, pageSize: number = 9) => {
      const pagesToPrefetch = [currentPage - 1, currentPage + 1];

      pagesToPrefetch.forEach((page) => {
        if (page > 0) {
          queryClient.prefetchQuery({
            queryKey: queryKeys.paginatedProperties.list(
              filters,
              page,
              pageSize
            ),
            queryFn: () => searchProperties({ filters, page, limit: pageSize }),
            staleTime: CACHE_CONFIG.prefetchStaleTime,
          });
        }
      });
    },
    [queryClient]
  );

  // Prefetch next page with hover/focus optimization
  const prefetchNextPage = useCallback(
    (filters: SearchFilters, currentPage: number, pageSize: number = 9) => {
      const nextPage = currentPage + 1;

      queryClient.prefetchQuery({
        queryKey: queryKeys.paginatedProperties.list(
          filters,
          nextPage,
          pageSize
        ),
        queryFn: () =>
          searchProperties({ filters, page: nextPage, limit: pageSize }),
        staleTime: CACHE_CONFIG.prefetchStaleTime,
      });
    },
    [queryClient]
  );

  // Prefetch previous page
  const prefetchPreviousPage = useCallback(
    (filters: SearchFilters, currentPage: number, pageSize: number = 9) => {
      const previousPage = currentPage - 1;

      if (previousPage > 0) {
        queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(
            filters,
            previousPage,
            pageSize
          ),
          queryFn: () =>
            searchProperties({ filters, page: previousPage, limit: pageSize }),
          staleTime: CACHE_CONFIG.prefetchStaleTime,
        });
      }
    },
    [queryClient]
  );

  // Invalidate search results when filters change
  const invalidateSearchResults = useCallback(
    (specificFilters?: SearchFilters) => {
      if (specificFilters) {
        // Invalidate specific search results
        queryClient.invalidateQueries({
          queryKey: queryKeys.paginatedProperties.all,
          predicate: (query) => {
            const queryKey = query.queryKey;
            if (
              queryKey.length >= 3 &&
              queryKey[0] === "paginated-properties" &&
              queryKey[1] === "list"
            ) {
              const queryFilters = queryKey[2] as { filters: SearchFilters };
              return areFiltersEqual(queryFilters.filters, specificFilters);
            }
            return false;
          },
        });
      } else {
        // Invalidate all search results
        queryClient.invalidateQueries({
          queryKey: queryKeys.paginatedProperties.all,
        });
      }
    },
    [queryClient]
  );

  // Remove stale cache entries to prevent memory bloat
  const cleanupStaleCache = useCallback(() => {
    const queryCache = queryClient.getQueryCache();
    const queries = queryCache.getAll();

    // Find search result queries
    const searchQueries = queries.filter(
      (query) =>
        query.queryKey[0] === "paginated-properties" &&
        query.queryKey[1] === "list"
    );

    // Sort by last updated time and remove oldest if exceeding limit
    if (searchQueries.length > CACHE_CONFIG.maxCacheSize) {
      const sortedQueries = searchQueries.sort(
        (a, b) => (a.state.dataUpdatedAt || 0) - (b.state.dataUpdatedAt || 0)
      );

      const queriesToRemove = sortedQueries.slice(
        0,
        searchQueries.length - CACHE_CONFIG.maxCacheSize
      );

      queriesToRemove.forEach((query) => {
        queryClient.removeQueries({ queryKey: query.queryKey });
      });
    }
  }, [queryClient]);

  // Reset pagination cache when filters change significantly
  const resetPaginationCache = useCallback(
    (newFilters: SearchFilters, oldFilters?: SearchFilters) => {
      // If location, price range, or other major filters changed, clear cache
      const majorFiltersChanged =
        oldFilters &&
        (newFilters.location !== oldFilters.location ||
          newFilters.minPrice !== oldFilters.minPrice ||
          newFilters.maxPrice !== oldFilters.maxPrice ||
          newFilters.guests !== oldFilters.guests ||
          newFilters.checkIn !== oldFilters.checkIn ||
          newFilters.checkOut !== oldFilters.checkOut);

      if (majorFiltersChanged || !oldFilters) {
        queryClient.removeQueries({
          queryKey: queryKeys.paginatedProperties.all,
        });
      }
    },
    [queryClient]
  );

  // Preload first page of popular searches
  const preloadPopularSearches = useCallback(() => {
    const popularFilters: SearchFilters[] = [
      // Popular city searches
      {
        location: "San Francisco",
        guests: 2,
        adults: 2,
        children: 0,
        infants: 0,
        pets: 0,
        priceType: "per_night",
        sortBy: "relevance",
        viewType: "grid",
        flexibleDates: false,
        instantBook: false,
        superhost: false,
      },
      {
        location: "New York",
        guests: 2,
        adults: 2,
        children: 0,
        infants: 0,
        pets: 0,
        priceType: "per_night",
        sortBy: "relevance",
        viewType: "grid",
        flexibleDates: false,
        instantBook: false,
        superhost: false,
      },
      // Price-based searches
      {
        maxPrice: 200,
        guests: 2,
        adults: 2,
        children: 0,
        infants: 0,
        pets: 0,
        priceType: "per_night",
        sortBy: "price_low",
        viewType: "grid",
        flexibleDates: false,
        instantBook: false,
        superhost: false,
      },
    ];

    popularFilters.forEach((filters) => {
      queryClient.prefetchQuery({
        queryKey: queryKeys.paginatedProperties.list(filters, 1, 9),
        queryFn: () => searchProperties({ filters, page: 1, limit: 9 }),
        staleTime: CACHE_CONFIG.staleTime,
      });
    });
  }, [queryClient]);

  // Set up automatic cache cleanup
  useEffect(() => {
    const interval = setInterval(cleanupStaleCache, 5 * 60 * 1000); // Every 5 minutes
    return () => clearInterval(interval);
  }, [cleanupStaleCache]);

  return {
    prefetchAdjacentPages,
    prefetchNextPage,
    prefetchPreviousPage,
    invalidateSearchResults,
    cleanupStaleCache,
    resetPaginationCache,
    preloadPopularSearches,
  };
}

// Utility function to compare filters for cache invalidation
function areFiltersEqual(
  filters1: SearchFilters,
  filters2: SearchFilters
): boolean {
  // Compare key filter properties that affect search results
  const keyProps: (keyof SearchFilters)[] = [
    "location",
    "minPrice",
    "maxPrice",
    "guests",
    "bedrooms",
    "bathrooms",
    "propertyTypes",
    "instantBook",
    "essentials",
    "checkIn",
    "checkOut",
    "sortBy",
  ];

  return keyProps.every((prop) => {
    const val1 = filters1[prop];
    const val2 = filters2[prop];

    // Handle array comparison
    if (Array.isArray(val1) && Array.isArray(val2)) {
      return (
        val1.length === val2.length &&
        val1.every((item, index) => item === val2[index])
      );
    }

    return val1 === val2;
  });
}

// Hook for automatic prefetching based on user behavior
export function useAutomaticPrefetching(
  filters: SearchFilters,
  currentPage: number,
  pageSize: number = 9
) {
  const { prefetchAdjacentPages, prefetchNextPage, prefetchPreviousPage } =
    useSearchCacheManagement();
  const queryClient = useQueryClient();

  // Prefetch adjacent pages when current page loads
  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchAdjacentPages(filters, currentPage, pageSize);
    }, 1000); // Delay to avoid interfering with current page load

    return () => clearTimeout(timer);
  }, [filters, currentPage, pageSize, prefetchAdjacentPages]);

  // Enhanced prefetch next page on hover/focus events with debouncing
  const handleNextPageHover = useCallback(() => {
    const timer = setTimeout(() => {
      prefetchNextPage(filters, currentPage, pageSize);
    }, 100); // Small delay to avoid excessive prefetching

    return () => clearTimeout(timer);
  }, [filters, currentPage, pageSize, prefetchNextPage]);

  // Enhanced prefetch previous page on hover/focus events
  const handlePreviousPageHover = useCallback(() => {
    const timer = setTimeout(() => {
      prefetchPreviousPage(filters, currentPage, pageSize);
    }, 100);

    return () => clearTimeout(timer);
  }, [filters, currentPage, pageSize, prefetchPreviousPage]);

  // Prefetch on page number hover for direct navigation
  const handlePageNumberHover = useCallback(
    (targetPage: number) => {
      if (targetPage !== currentPage) {
        const timer = setTimeout(() => {
          queryClient.prefetchQuery({
            queryKey: queryKeys.paginatedProperties.list(
              filters,
              targetPage,
              pageSize
            ),
            queryFn: () =>
              searchProperties({ filters, page: targetPage, limit: pageSize }),
            staleTime: CACHE_CONFIG.prefetchStaleTime,
          });
        }, 200); // Slightly longer delay for page numbers

        return () => clearTimeout(timer);
      }
      return undefined;
    },
    [filters, currentPage, pageSize, queryClient]
  );

  // Set up background refetching for stale data (removed - causing too frequent invalidations)

  return {
    handleNextPageHover,
    handlePreviousPageHover,
    handlePageNumberHover,
  };
}
