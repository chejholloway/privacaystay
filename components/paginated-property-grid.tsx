"use client";

import { useEffect, useMemo, useRef } from "react";
import { Property, SearchFilters } from "@/types";
import { PropertyGrid } from "./property-grid";
import { PaginationControls } from "./pagination-controls";
import { usePropertySearch } from "@/hooks/use-property-search";
import { useAutomaticPrefetching } from "@/hooks/use-search-cache-management";
import { useOptimisticSearchFilters } from "@/hooks/use-optimistic-search-filters";
import { usePaginationRouter } from "@/hooks/use-pagination-router";
import { useAnnounce } from "@/hooks/use-announce";
import {
  PropertySearchErrorBoundary,
  PaginationErrorBoundary,
} from "./query-error-boundary";
import {
  PaginationLoadingOverlay,
  InitialLoadingState,
  StaleDataIndicator,
} from "./query-loading-states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PaginatedPropertyGridProps {
  initialProperties?: Property[];
  initialTotalCount?: number;
  initialPage?: number;
  filters: SearchFilters;
  pageSize?: number;
  className?: string;
  onPageChange?: (page: number) => void;
  onFiltersChange?: (filters: SearchFilters) => void;
}

export function PaginatedPropertyGrid({
  initialProperties = [],
  initialTotalCount = 0,
  initialPage = 1,
  filters,
  pageSize = 9,
  className = "",
  onPageChange,
}: PaginatedPropertyGridProps) {
  const { getCurrentPage, goToPage, handleInvalidPage } = usePaginationRouter();

  // Get current page from URL or props
  const currentPage = useMemo(() => {
    const page = getCurrentPage();
    if (process.env.NODE_ENV === "development") {
      // Debug: "Current page from URL:", page
    }
    return page;
  }, [getCurrentPage]);

  // Use TanStack Query for data fetching
  const query = usePropertySearch(filters, currentPage, pageSize);
  const {
    properties,
    pagination,
    isLoading,
    isError,
    error,
    isPlaceholderData,
    prefetchNextPage,
    prefetchPreviousPage,
    refetch,
  } = query;

  // Set up automatic prefetching
  const {
    handleNextPageHover,
    handlePreviousPageHover,
    handlePageNumberHover,
  } = useAutomaticPrefetching(filters, currentPage, pageSize);

  // Set up optimistic updates
  const { optimisticPageChange } = useOptimisticSearchFilters();

  const announceMessage = useAnnounce();

  // Use initial data if available and no cached data exists
  const displayProperties = useMemo(() => {
    if (properties.length > 0) {
      return properties;
    }
    if (currentPage === initialPage && initialProperties.length > 0) {
      return initialProperties;
    }
    return [];
  }, [properties, initialProperties, currentPage, initialPage]);

  // Calculate pagination info
  const paginationInfo = useMemo(() => {
    if (pagination) {
      return pagination;
    }
    // Fallback to initial data
    if (currentPage === initialPage && initialTotalCount > 0) {
      const totalPages = Math.ceil(initialTotalCount / pageSize);
      return {
        currentPage,
        totalPages,
        pageSize,
        totalCount: initialTotalCount,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1,
      };
    }
    return null;
  }, [pagination, currentPage, initialPage, initialTotalCount, pageSize]);

  // Handle page navigation
  const handlePageChange = (page: number) => {
    // Validate page number and handle invalid pages
    if (paginationInfo) {
      const validPage = handleInvalidPage(page, paginationInfo.totalPages);
      if (validPage !== page) {
        return; // URL will be updated by handleInvalidPage
      }
    }

    // Optimistically update page state for immediate UI feedback
    optimisticPageChange(filters, page, pageSize);

    // Announce page change to screen readers
    announceMessage(
      `Loading page ${page} of ${paginationInfo?.totalPages || 1}`
    );

    // Update URL using pagination router
    goToPage(page);

    // Call optional callback
    onPageChange?.(page);
  };

  // Prefetch adjacent pages when data loads
  useEffect(() => {
    if (!isLoading && !isError && paginationInfo) {
      const timer = setTimeout(() => {
        prefetchNextPage();
        prefetchPreviousPage();
        // Removed prefetchRelatedSearches to prevent excessive prefetching
      }, 1000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    isLoading,
    isError,
    paginationInfo,
    prefetchNextPage,
    prefetchPreviousPage,
  ]);

  // Invalidate cache when filters change significantly (removed - causing constant refreshing)
  // The usePropertySearch hook already handles cache invalidation properly

  // Announce result count once per filter set, when the search completes
  const resultCount = paginationInfo?.totalCount;
  const filtersKey = JSON.stringify(filters);
  const lastAnnouncedFilters = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || isError || resultCount === undefined) return;
    if (lastAnnouncedFilters.current === filtersKey) return;
    lastAnnouncedFilters.current = filtersKey;
    announceMessage(
      resultCount === 0
        ? "No properties found"
        : `${resultCount} ${resultCount === 1 ? "property" : "properties"} found`
    );
  }, [resultCount, isLoading, isError, filtersKey, announceMessage]);

  // Handle retry on error
  const handleRetry = () => {
    refetch();
  };

  // Loading state for initial load
  if (isLoading && displayProperties.length === 0) {
    return (
      <div className={className}>
        <InitialLoadingState />
      </div>
    );
  }

  // Error state
  if (isError && displayProperties.length === 0) {
    return (
      <PropertySearchErrorBoundary>
        <div className={className}>
          <PropertyGridError error={error} onRetry={handleRetry} />
        </div>
      </PropertySearchErrorBoundary>
    );
  }

  // No results state
  if (!isLoading && displayProperties.length === 0) {
    return (
      <div className={className}>
        <PropertyGridEmpty />
      </div>
    );
  }

  return (
    <PropertySearchErrorBoundary>
      <div className={className}>
        {/* Stale data indicator - temporarily disabled to prevent constant refreshing */}
        {false &&
          query.isStale &&
          !isLoading &&
          displayProperties.length > 0 && (
            <StaleDataIndicator onRefresh={refetch} />
          )}

        {/* Properties Grid */}
        <div className="relative">
          {/* Loading overlay for page transitions */}
          {isPlaceholderData && (
            <PaginationLoadingOverlay currentPage={currentPage} />
          )}

          <div
            role="region"
            aria-label={`Property listings, page ${currentPage} of ${paginationInfo?.totalPages || 1}`}
            aria-live="polite"
            aria-busy={isLoading || isPlaceholderData}
          >
            <PropertyGrid
              properties={displayProperties}
              loading={false} // We handle loading states separately
              pageSize={pageSize}
              className="mb-8"
            />
          </div>
        </div>

        {/* Pagination Controls */}
        {paginationInfo && paginationInfo.totalPages > 1 && (
          <PaginationErrorBoundary>
            <div className="flex justify-center">
              <PaginationControls
                currentPage={paginationInfo.currentPage}
                totalPages={paginationInfo.totalPages}
                totalCount={paginationInfo.totalCount}
                pageSize={paginationInfo.pageSize}
                onPageChange={handlePageChange}
                loading={isLoading || isPlaceholderData}
                onNextPageHover={handleNextPageHover}
                onPreviousPageHover={handlePreviousPageHover}
                onPageNumberHover={handlePageNumberHover}
              />
            </div>
          </PaginationErrorBoundary>
        )}

        {/* Show pagination even if only 1 page for debugging */}
        {process.env.NODE_ENV === "development" &&
          paginationInfo &&
          paginationInfo.totalPages === 1 && (
            <div className="flex justify-center">
              <div className="text-sm text-gray-500 p-4">
                Only 1 page ({paginationInfo.totalCount} items)
              </div>
            </div>
          )}

        {/* Error banner for page transition errors */}
        {isError && displayProperties.length > 0 && (
          <div className="mt-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  Failed to load page {currentPage}. Showing cached results.
                </span>
                <Button variant="outline" size="sm" onClick={handleRetry}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        )}
      </div>
    </PropertySearchErrorBoundary>
  );
}

// Remove the local PropertyGridSkeleton - using the one from query-loading-states

// Error state component
function PropertyGridError({
  error,
  onRetry,
}: {
  error: Error | null;
  onRetry: () => void;
}) {
  return (
    <div className="text-center py-12">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          Failed to load properties
        </h3>
        <p className="text-slate-500 mb-4">
          {error?.message ||
            "Something went wrong while loading properties. Please try again."}
        </p>
        <Button onClick={onRetry} variant="outline">
          Try Again
        </Button>
      </div>
    </div>
  );
}

// Empty state component
function PropertyGridEmpty() {
  return (
    <div className="text-center py-12">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
          <svg
            className="w-8 h-8 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          No properties found
        </h3>
        <p className="text-slate-500">
          Try adjusting your search criteria or filters to find more properties.
        </p>
      </div>
    </div>
  );
}
