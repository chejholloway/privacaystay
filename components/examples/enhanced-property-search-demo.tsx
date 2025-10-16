/**
 * Demo component showcasing the enhanced property search with advanced caching
 * This demonstrates all the features implemented in task 3
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  usePropertySearch,
  useSearchSuggestions,
  useSearchCacheManager,
  useAdvancedSearchCache,
  useSearchPerformanceMonitor,
} from "@/hooks/use-property-search";
import { SearchFilters, DEFAULT_SEARCH_FILTERS } from "@/types/search";

export function EnhancedPropertySearchDemo() {
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_SEARCH_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Handle hydration
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Main property search with pagination and caching
  const {
    properties,
    pagination,
    isLoading,
    error,
    prefetchNextPage,
    prefetchPreviousPage: _prefetchPreviousPage,
    prefetchPropertyDetails,
    isValidParams,
    paramErrors,
  } = usePropertySearch(filters, currentPage, 9, {
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Search suggestions with debouncing (only after hydration)
  const { suggestions, isDebouncing, recentSearches, clearRecentSearches } =
    useSearchSuggestions(searchQuery, {
      enabled: isHydrated,
      debounceMs: 300,
      maxSuggestions: 8,
      includeRecent: isHydrated,
    });

  // Cache management utilities
  const {
    prefetchAroundPage,
    prefetchRelatedSearches,
    getCacheStats,
    cleanupOldCache: _cleanupOldCache,
    handleMemoryPressure,
  } = useSearchCacheManager();

  // Advanced cache management
  const {
    getCacheAnalytics,
    performCacheCleanup,
    prefetchWithStrategy,
    invalidateRelatedCache: _invalidateRelatedCache,
    warmupCache,
  } = useAdvancedSearchCache();

  // Performance monitoring
  const {
    metrics: _metrics,
    recordSearchMetric: _recordSearchMetric,
    getPerformanceReport,
  } = useSearchPerformanceMonitor();

  // Handle filter changes
  const handleFilterChange = (newFilters: Partial<SearchFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    setCurrentPage(1); // Reset to first page
  };

  // Handle location search
  const handleLocationSearch = (location: string) => {
    handleFilterChange({ location });
    setSearchQuery(location);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);

    // Prefetch adjacent pages
    setTimeout(() => {
      prefetchAroundPage(filters, page, 9, 1);
    }, 500);
  };

  // Handle property hover for prefetching
  const handlePropertyHover = (propertyId: string) => {
    prefetchPropertyDetails(propertyId);
  };

  // Prefetch related searches when filters change
  useEffect(() => {
    if (filters.location) {
      const timer = setTimeout(() => {
        prefetchRelatedSearches(filters);
      }, 2000);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [filters, prefetchRelatedSearches]);

  // Auto-prefetch next page when near the end
  useEffect(() => {
    if (pagination?.hasNextPage) {
      const timer = setTimeout(() => {
        prefetchNextPage();
      }, 1000);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [pagination?.hasNextPage, prefetchNextPage]);

  // Warm up cache with popular searches on mount
  useEffect(() => {
    const popularFilters: SearchFilters[] = [
      { ...DEFAULT_SEARCH_FILTERS, location: "New York", guests: 2 },
      { ...DEFAULT_SEARCH_FILTERS, location: "San Francisco", guests: 4 },
      {
        ...DEFAULT_SEARCH_FILTERS,
        location: "Los Angeles",
        minPrice: 100,
        maxPrice: 300,
      },
    ];

    warmupCache(popularFilters);
  }, [warmupCache]);

  // Only get cache stats after hydration to avoid SSR mismatch
  const cacheStats = isHydrated
    ? getCacheStats()
    : { totalCachedPages: 0, totalProperties: 0 };
  const cacheAnalytics = isHydrated
    ? getCacheAnalytics()
    : {
        estimatedMemoryMB: 0,
        hitRate: 0,
        uniqueFilterCombinations: 0,
      };
  const performanceReport = isHydrated
    ? getPerformanceReport()
    : {
        averageSearchTime: 0,
        successRate: 0,
        totalSearches: 0,
      };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-2xl font-bold mb-6">
          Enhanced Property Search Demo
        </h1>

        {/* Search Input with Suggestions */}
        <div className="relative mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search locations..."
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />

          {isDebouncing && (
            <div className="absolute right-3 top-3">
              <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
          )}

          {/* Suggestions Dropdown */}
          {isHydrated && suggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleLocationSearch(suggestion)}
                  className="w-full text-left p-3 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Searches */}
        {isHydrated && recentSearches.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-700">
                Recent Searches
              </h3>
              <button
                onClick={clearRecentSearches}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.slice(0, 5).map((recent, index) => (
                <button
                  key={index}
                  onClick={() => handleLocationSearch(recent)}
                  className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-full"
                >
                  {recent}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label
              htmlFor="guests-select"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Guests
            </label>
            <select
              id="guests-select"
              value={filters.guests}
              onChange={(e) =>
                handleFilterChange({ guests: parseInt(e.target.value) })
              }
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                <option key={num} value={num}>
                  {num} guest{num > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="min-price"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Min Price
            </label>
            <input
              id="min-price"
              type="number"
              value={filters.minPrice || ""}
              onChange={(e) =>
                handleFilterChange({
                  minPrice: e.target.value
                    ? parseInt(e.target.value)
                    : undefined,
                })
              }
              placeholder="Min price"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label
              htmlFor="max-price"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Max Price
            </label>
            <input
              id="max-price"
              type="number"
              value={filters.maxPrice || ""}
              onChange={(e) =>
                handleFilterChange({
                  maxPrice: e.target.value
                    ? parseInt(e.target.value)
                    : undefined,
                })
              }
              placeholder="Max price"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label
              htmlFor="sort-by"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Sort By
            </label>
            <select
              id="sort-by"
              value={filters.sortBy}
              onChange={(e) =>
                handleFilterChange({
                  sortBy: e.target.value as
                    | "relevance"
                    | "price_low"
                    | "price_high"
                    | "rating"
                    | "newest",
                })
              }
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="relevance">Best Match</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Validation Errors */}
        {!isValidParams && paramErrors.length > 0 && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <h4 className="text-sm font-medium text-red-800 mb-1">
              Please fix the following:
            </h4>
            <ul className="text-sm text-red-700 list-disc list-inside">
              {paramErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Cache Analytics Toggle */}
        <div className="mb-4">
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            {showAnalytics ? "Hide" : "Show"} Cache Analytics
          </button>
        </div>

        {/* Cache Analytics */}
        {showAnalytics && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-semibold mb-3">Cache Analytics</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-700">Basic Stats</h4>
                <p className="text-sm">
                  Cached Pages: {cacheStats.totalCachedPages}
                </p>
                <p className="text-sm">
                  Total Properties: {cacheStats.totalProperties}
                </p>
              </div>

              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-700">
                  Advanced Analytics
                </h4>
                <p className="text-sm">
                  Memory Usage: {cacheAnalytics.estimatedMemoryMB}MB
                </p>
                <p className="text-sm">
                  Hit Rate: {Math.round(cacheAnalytics.hitRate * 100)}%
                </p>
                <p className="text-sm">
                  Unique Filters: {cacheAnalytics.uniqueFilterCombinations}
                </p>
              </div>

              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-700">Performance</h4>
                <p className="text-sm">
                  Avg Search Time: {performanceReport.averageSearchTime}ms
                </p>
                <p className="text-sm">
                  Success Rate:{" "}
                  {Math.round(performanceReport.successRate * 100)}%
                </p>
                <p className="text-sm">
                  Total Searches: {performanceReport.totalSearches}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => performCacheCleanup()}
                className="px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700"
              >
                Cleanup Cache
              </button>
              <button
                onClick={() => handleMemoryPressure()}
                className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
              >
                Force Memory Cleanup
              </button>
              <button
                onClick={() =>
                  prefetchWithStrategy(filters, currentPage, 9, {
                    maxConcurrentRequests: 2,
                    maxPrefetchRange: 3,
                    enableRelatedSearches: true,
                  })
                }
                className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
              >
                Prefetch Strategy
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Search Results */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">
            Search Results{" "}
            {pagination && `(${pagination.totalCount} properties)`}
          </h2>

          {isLoading && (
            <div className="flex items-center space-x-2">
              <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full"></div>
              <span className="text-sm text-gray-600">Loading...</span>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-800">Error: {error.message}</p>
          </div>
        )}

        {/* Property Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {properties.map((property) => (
            <div
              key={property.id}
              onMouseEnter={() => handlePropertyHover(property.id)}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="aspect-video bg-gray-200 rounded-md mb-3 flex items-center justify-center">
                <span className="text-gray-500">Property Image</span>
              </div>
              <h3 className="font-semibold text-lg mb-1">{property.title}</h3>
              <p className="text-gray-600 text-sm mb-2">
                {property.city}, {property.state}
              </p>
              <p className="text-lg font-bold text-blue-600">
                ${property.price_per_night}/night
              </p>
              <div className="flex items-center mt-2">
                <span className="text-sm text-gray-500">
                  {property.bedrooms} bed • {property.bathrooms} bath •{" "}
                  {property.max_guests} guests
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-center space-x-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!pagination.hasPreviousPage}
              className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>

            <span className="px-4 py-2 text-sm text-gray-700">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default EnhancedPropertySearchDemo;
