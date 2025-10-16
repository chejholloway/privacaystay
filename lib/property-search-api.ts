/**
 * API functions for property search with TanStack Query integration
 * Provides paginated search functionality with proper error handling and response typing
 */

import { SearchFilters, SearchResponse, Property } from "@/types";

// Enhanced search response for pagination
export interface PaginatedSearchResponse extends SearchResponse {
  pagination: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

// Search parameters interface
export interface SearchPropertiesParams {
  filters: SearchFilters;
  page?: number;
  limit?: number;
  includeUnavailable?: boolean;
}

// API Error class for better error handling
export class SearchAPIError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: any
  ) {
    super(message);
    this.name = "SearchAPIError";
  }
}

/**
 * Main search function for TanStack Query
 * Returns paginated property results with enhanced metadata
 */
export async function searchProperties(
  params: SearchPropertiesParams
): Promise<PaginatedSearchResponse> {
  const { filters, page = 1, limit = 9, includeUnavailable = false } = params;

  try {
    // Build query parameters
    const searchParams = new URLSearchParams();

    // Add filters to search params
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            searchParams.set(key, value.join(","));
          }
        } else {
          searchParams.set(key, String(value));
        }
      }
    });

    // Add pagination parameters
    searchParams.set("page", String(page));
    searchParams.set("limit", String(limit));

    if (includeUnavailable) {
      searchParams.set("includeUnavailable", "true");
    }

    // Make API request
    const response = await fetch(
      `/api/search/properties?${searchParams.toString()}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new SearchAPIError(
        errorData.error || "Search request failed",
        response.status,
        errorData.details
      );
    }

    const data: SearchResponse = await response.json();

    // Calculate pagination metadata
    const totalCount = data.count || 0;
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    // Return enhanced response with pagination metadata
    return {
      ...data,
      pagination: {
        currentPage: page,
        totalPages,
        pageSize: limit,
        totalCount,
        hasNextPage,
        hasPreviousPage,
      },
    };
  } catch (error) {
    // Re-throw SearchAPIError as-is
    if (error instanceof SearchAPIError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new SearchAPIError(
        "Network error - please check your connection",
        0
      );
    }

    // Handle other errors
    throw new SearchAPIError(
      error instanceof Error ? error.message : "Unknown search error",
      500
    );
  }
}

/**
 * Search properties with simplified parameters (for backward compatibility)
 */
export async function searchPropertiesSimple(
  filters: SearchFilters,
  page: number = 1,
  limit: number = 9
): Promise<PaginatedSearchResponse> {
  return searchProperties({ filters, page, limit });
}

/**
 * Get property suggestions based on partial search query
 */
export async function getSearchSuggestions(query: string): Promise<string[]> {
  if (!query || query.length < 2) {
    return [];
  }

  try {
    const response = await fetch(
      `/api/search/suggestions?q=${encodeURIComponent(query)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      // Don't throw for suggestions - just return empty array
      return [];
    }

    const data = await response.json();
    return data.suggestions || [];
  } catch (error) {
    console.warn("Failed to fetch search suggestions:", error);
    return [];
  }
}

/**
 * Prefetch next page of search results
 * Used for performance optimization
 */
export async function prefetchSearchPage(
  filters: SearchFilters,
  page: number,
  limit: number = 9
): Promise<PaginatedSearchResponse> {
  return searchProperties({ filters, page, limit });
}

/**
 * Check if search results are cached
 * Helper function for cache management
 */
export function getSearchCacheKey(
  filters: SearchFilters,
  page: number,
  limit: number
): string {
  const sortedFilters = Object.keys(filters)
    .sort()
    .reduce(
      (result, key) => {
        const value = (filters as any)[key];
        if (value !== undefined && value !== null && value !== "") {
          result[key] = Array.isArray(value)
            ? value.sort().join(",")
            : String(value);
        }
        return result;
      },
      {} as Record<string, string>
    );

  return JSON.stringify({ filters: sortedFilters, page, limit });
}

/**
 * Validate search parameters before making API call
 */
export function validateSearchParams(params: SearchPropertiesParams): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const { filters, page = 1, limit = 9 } = params;

  // Validate page
  if (page < 1) {
    errors.push("Page must be greater than 0");
  }

  // Validate limit
  if (limit < 1 || limit > 100) {
    errors.push("Limit must be between 1 and 100");
  }

  // Validate guest count
  const totalGuests =
    (filters.adults || 0) + (filters.children || 0) + (filters.infants || 0);
  if (totalGuests < 1) {
    errors.push("At least 1 guest is required");
  }
  if (totalGuests > 20) {
    errors.push("Maximum 20 guests allowed");
  }

  // Validate price range
  if (
    filters.minPrice &&
    filters.maxPrice &&
    filters.minPrice > filters.maxPrice
  ) {
    errors.push("Minimum price cannot be greater than maximum price");
  }

  // Validate dates
  if (filters.checkIn && filters.checkOut) {
    const checkIn = new Date(filters.checkIn);
    const checkOut = new Date(filters.checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkIn < today) {
      errors.push("Check-in date cannot be in the past");
    }
    if (checkOut <= checkIn) {
      errors.push("Check-out date must be after check-in date");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Transform search response for consistent data structure
 */
export function transformSearchResponse(
  response: SearchResponse,
  page: number,
  limit: number
): PaginatedSearchResponse {
  const totalCount = response.count || 0;
  const totalPages = Math.ceil(totalCount / limit);

  return {
    ...response,
    pagination: {
      currentPage: page,
      totalPages,
      pageSize: limit,
      totalCount,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}
