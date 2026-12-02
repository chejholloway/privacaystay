"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { SearchFilters } from "@/types";
import { queryKeys } from "@/lib/query-keys";
import { searchProperties } from "@/lib/property-search-api";

interface FilterUpdateContext {
  previousFilters: SearchFilters;
  previousResults?: unknown;
}

export function useOptimisticSearchFilters() {
  const queryClient = useQueryClient();

  // Optimistic filter update mutation
  const updateFiltersMutation = useMutation({
    mutationFn: async ({
      newFilters,
      page = 1,
      limit = 9,
    }: {
      newFilters: SearchFilters;
      page?: number;
      limit?: number;
    }) => {
      // Perform the actual search with new filters
      return await searchProperties({ filters: newFilters, page, limit });
    },
    onMutate: async ({
      newFilters,
      page = 1,
      limit = 9,
    }): Promise<FilterUpdateContext> => {
      // Cancel any outgoing refetches for the current query
      const queryKey = queryKeys.paginatedProperties.list(
        newFilters,
        page,
        limit
      );
      await queryClient.cancelQueries({ queryKey });

      // Snapshot the previous value
      const previousResults = queryClient.getQueryData(queryKey);

      // Get previous filters from any existing query
      const existingQueries = queryClient.getQueryCache().findAll({
        queryKey: queryKeys.paginatedProperties.lists(),
      });

      const previousFilters =
        existingQueries.length > 0
          ? (existingQueries[0].queryKey[2] as { filters?: SearchFilters })
              ?.filters || newFilters
          : newFilters;

      // Optimistically set loading state
      queryClient.setQueryData(queryKey, (old: unknown) => {
        const oldData = old as
          | { data?: unknown[]; pagination?: Record<string, unknown> }
          | undefined;
        return {
          ...(oldData ?? {}),
          isLoading: true,
          data: oldData?.data || [],
          pagination: oldData?.pagination || {
            currentPage: page,
            totalPages: 1,
            pageSize: limit,
            totalCount: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };
      });

      return { previousFilters, previousResults };
    },
    onError: (error, { newFilters, page = 1, limit = 9 }, context) => {
      // Rollback on error
      if (context?.previousResults) {
        const queryKey = queryKeys.paginatedProperties.list(
          newFilters,
          page,
          limit
        );
        queryClient.setQueryData(queryKey, context.previousResults);
      }

      console.error("Filter update failed:", error);
    },
    onSuccess: (data, { newFilters, page = 1, limit = 9 }) => {
      // Update the cache with the new results
      const queryKey = queryKeys.paginatedProperties.list(
        newFilters,
        page,
        limit
      );
      queryClient.setQueryData(queryKey, data);

      // Invalidate other pages with different filters to ensure consistency
      queryClient.invalidateQueries({
        queryKey: queryKeys.paginatedProperties.lists(),
        predicate: (query) => {
          const queryFilters = (
            query.queryKey[2] as { filters?: SearchFilters }
          )?.filters;
          return !!queryFilters && !areFiltersEqual(queryFilters, newFilters);
        },
      });
    },
    onSettled: (_data, _error, variables) => {
      // Always refetch to ensure data consistency
      const { newFilters, page = 1, limit = 9 } = variables;
      const queryKey = queryKeys.paginatedProperties.list(
        newFilters,
        page,
        limit
      );
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Optimistic page change with filter preservation
  const optimisticPageChange = useCallback(
    (filters: SearchFilters, newPage: number, limit: number = 9) => {
      const queryKey = queryKeys.paginatedProperties.list(
        filters,
        newPage,
        limit
      );

      // Check if we already have this page cached
      const cachedData = queryClient.getQueryData(queryKey);

      if (!cachedData) {
        // Optimistically show loading state for new page
        queryClient.setQueryData(queryKey, {
          data: [],
          pagination: {
            currentPage: newPage,
            totalPages: 1,
            pageSize: limit,
            totalCount: 0,
            hasNextPage: false,
            hasPreviousPage: newPage > 1,
          },
          isLoading: true,
        });

        // Prefetch the actual data
        queryClient.prefetchQuery({
          queryKey,
          queryFn: () => searchProperties({ filters, page: newPage, limit }),
        });
      }
    },
    [queryClient]
  );

  // Batch filter updates to reduce API calls
  const batchFilterUpdates = useCallback(
    (filterUpdates: Partial<SearchFilters>, currentFilters: SearchFilters) => {
      const newFilters = { ...currentFilters, ...filterUpdates };

      // Debounce the actual API call
      const timeoutId = setTimeout(() => {
        updateFiltersMutation.mutate({ newFilters, page: 1 });
      }, 300);

      // Immediately update UI optimistically
      const queryKey = queryKeys.paginatedProperties.list(newFilters, 1, 9);
      queryClient.setQueryData(queryKey, (old: unknown) => ({
        ...(old as object),
        isLoading: true,
      }));

      return () => clearTimeout(timeoutId);
    },
    [updateFiltersMutation, queryClient]
  );

  // Prefetch related searches based on current filters
  const prefetchRelatedSearches = useCallback(
    (currentFilters: SearchFilters) => {
      // Prefetch searches with slight variations
      const variations = [
        // Price range variations
        {
          ...currentFilters,
          minPrice: Math.max(0, (currentFilters.minPrice || 0) - 50),
        },
        {
          ...currentFilters,
          maxPrice: (currentFilters.maxPrice || 1000) + 100,
        },
        // Guest count variations
        {
          ...currentFilters,
          guests: Math.max(1, (currentFilters.guests || 2) - 1),
        },
        { ...currentFilters, guests: (currentFilters.guests || 2) + 1 },
      ];

      variations.forEach((filters) => {
        queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(filters, 1, 9),
          queryFn: () => searchProperties({ filters, page: 1, limit: 9 }),
          staleTime: 2 * 60 * 1000, // 2 minutes
        });
      });
    },
    [queryClient]
  );

  return {
    updateFilters: (newFilters: SearchFilters, page?: number, limit?: number) =>
      updateFiltersMutation.mutate({ newFilters, page, limit }),
    optimisticPageChange,
    batchFilterUpdates,
    prefetchRelatedSearches,

    // Mutation states
    isUpdatingFilters: updateFiltersMutation.isPending,
    filterUpdateError: updateFiltersMutation.error,
  };
}

// Helper function to compare filters
function areFiltersEqual(
  filters1: SearchFilters,
  filters2: SearchFilters
): boolean {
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
