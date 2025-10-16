/**
 * Example component demonstrating TanStack Query integration with existing search context
 * This shows how to use the integrated search functionality in components
 */

"use client";

import React, { useState } from "react";
import {
  useSearchContextIntegration,
  useSimpleSearch,
} from "@/hooks/use-search-context-integration";
import { usePropertySearch } from "@/hooks/use-property-search";
import { SearchFilters, Property } from "@/types";

// Example 1: Basic search integration
export function BasicSearchExample() {
  const { filters, results, loading, search, updateFilters } =
    useSimpleSearch();
  const [location, setLocation] = useState("");

  const handleSearch = async () => {
    await search({ location });
  };

  const handleFilterUpdate = (newFilters: Partial<SearchFilters>) => {
    updateFilters(newFilters);
  };

  return (
    <div className="p-4 border rounded-lg">
      <h3 className="text-lg font-semibold mb-4">Basic Search Integration</h3>

      <div className="space-y-4">
        <div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Enter location..."
            className="w-full p-2 border rounded"
          />
          <button
            onClick={handleSearch}
            disabled={loading}
            className="mt-2 px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        <div>
          <div className="block text-sm font-medium mb-1">Price Range</div>
          <div className="flex gap-2">
            <input
              id="min-price-range"
              type="number"
              placeholder="Min price"
              onChange={(e) =>
                handleFilterUpdate({
                  minPrice: Number(e.target.value) || undefined,
                })
              }
              className="flex-1 p-2 border rounded"
              aria-label="Minimum price"
            />
            <input
              id="max-price-range"
              type="number"
              placeholder="Max price"
              onChange={(e) =>
                handleFilterUpdate({
                  maxPrice: Number(e.target.value) || undefined,
                })
              }
              className="flex-1 p-2 border rounded"
              aria-label="Maximum price"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="guests-input"
            className="block text-sm font-medium mb-1"
          >
            Guests
          </label>
          <input
            id="guests-input"
            type="number"
            min="1"
            value={filters.guests}
            onChange={(e) =>
              handleFilterUpdate({ guests: Number(e.target.value) })
            }
            className="w-full p-2 border rounded"
          />
        </div>

        <div className="mt-4">
          <p className="text-sm text-gray-600">
            Found {results.length} properties
          </p>
          {results.slice(0, 3).map((property) => (
            <div key={property.id} className="mt-2 p-2 border rounded">
              <h4 className="font-medium">{property.title}</h4>
              <p className="text-sm text-gray-600">
                {property.city}, {property.state}
              </p>
              <p className="text-sm font-medium">
                ${property.price_per_night}/night
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Example 2: Advanced search with pagination
export function AdvancedSearchExample() {
  const integration = useSearchContextIntegration({
    preferQuerySearch: true,
    enableAutoSync: true,
  });

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 9;

  // Use the property search hook directly for pagination
  const { properties, pagination, isLoading, error } = usePropertySearch(
    integration.state.filters,
    currentPage,
    pageSize,
    {
      enabled: true,
      staleTime: 5 * 60 * 1000,
    }
  );

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    // Prefetch adjacent pages for better UX
    integration.prefetchNextPage(newPage, pageSize);
    integration.prefetchPreviousPage(newPage, pageSize);
  };

  const handleFavoriteToggle = async (propertyId: string) => {
    try {
      await integration.toggleFavorite(propertyId);
    } catch (error) {
      // Log error for debugging
      // eslint-disable-next-line no-console
      console.error("Failed to toggle favorite:", error);
    }
  };

  return (
    <div className="p-4 border rounded-lg">
      <h3 className="text-lg font-semibold mb-4">
        Advanced Search with Pagination
      </h3>

      <div className="space-y-4">
        {/* Search Status */}
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-600">
            {isLoading
              ? "Loading..."
              : error
                ? "Error loading results"
                : `Page ${currentPage} of ${pagination?.totalPages || 1}`}
          </p>
          <button
            onClick={() => integration.enhanced.invalidateSearchCache()}
            className="text-sm text-blue-500 hover:underline"
          >
            Refresh Cache
          </button>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((property: Property) => (
            <div key={property.id} className="border rounded-lg p-4">
              <h4 className="font-medium">{property.title}</h4>
              <p className="text-sm text-gray-600">
                {property.city}, {property.state}
              </p>
              <p className="text-sm font-medium">
                ${property.price_per_night}/night
              </p>
              <button
                onClick={() => handleFavoriteToggle(property.id)}
                className="mt-2 text-sm text-red-500 hover:underline"
              >
                ♥ Favorite
              </button>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {pagination && (
          <div className="flex justify-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!pagination.hasPreviousPage}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Previous
            </button>

            <span className="px-3 py-1">
              {currentPage} / {pagination.totalPages}
            </span>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}

        {/* Cache Info (for debugging) */}
        <details className="text-xs text-gray-500">
          <summary>Cache Information</summary>
          <pre className="mt-2 p-2 bg-gray-100 rounded">
            {JSON.stringify(integration.getCacheInfo(), null, 2)}
          </pre>
        </details>
      </div>
    </div>
  );
}

// Example 3: Migration helper component
export function SearchMigrationExample() {
  const [useNewSearch, setUseNewSearch] = useState(false);

  const integration = useSearchContextIntegration({
    preferQuerySearch: useNewSearch,
    fallbackToLegacy: true,
  });

  return (
    <div className="p-4 border rounded-lg">
      <h3 className="text-lg font-semibold mb-4">Search Migration Example</h3>

      <div className="space-y-4">
        <div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={useNewSearch}
              onChange={(e) => setUseNewSearch(e.target.checked)}
            />
            Use TanStack Query Search
          </label>
        </div>

        <div className="text-sm text-gray-600">
          <p>
            Current mode: {useNewSearch ? "TanStack Query" : "Legacy Search"}
          </p>
          <p>Results: {integration.state.results.length} properties</p>
          <p>Loading: {integration.state.loading ? "Yes" : "No"}</p>
        </div>

        <button
          onClick={() => integration.search()}
          disabled={integration.state.loading}
          className="px-4 py-2 bg-green-500 text-white rounded disabled:opacity-50"
        >
          Search with {useNewSearch ? "Query" : "Legacy"} Method
        </button>

        <div className="text-xs">
          <p>
            This example shows how you can gradually migrate from legacy search
            to TanStack Query.
          </p>
          <p>
            The integration automatically handles fallbacks and maintains
            compatibility.
          </p>
        </div>
      </div>
    </div>
  );
}
