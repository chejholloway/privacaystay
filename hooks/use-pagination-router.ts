"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback, useMemo } from "react";
import { PropertyType, SearchFilters } from "@/types";

// Hook for managing pagination URL parameters
export function usePaginationRouter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // Get current page from URL
  const getCurrentPage = useCallback((): number => {
    const pageParam = searchParams.get("page");
    const page = pageParam ? parseInt(pageParam, 10) : 1;

    // Validate page number
    if (isNaN(page) || page < 1) {
      return 1;
    }

    return page;
  }, [searchParams]);

  // Update page in URL without full reload
  const updatePage = useCallback(
    (page: number, options?: { scroll?: boolean }) => {
      const params = new URLSearchParams(searchParams);

      if (page <= 1) {
        params.delete("page");
      } else {
        params.set("page", page.toString());
      }

      const newUrl = `${pathname}${params.toString() ? `?${params.toString()}` : ""}`;

      router.push(newUrl, {
        scroll: options?.scroll ?? false,
      });
    },
    [router, searchParams, pathname]
  );

  // Navigate to specific page
  const goToPage = useCallback(
    (page: number) => {
      if (page < 1) return;
      updatePage(page);
    },
    [updatePage]
  );

  // Navigate to next page
  const goToNextPage = useCallback(
    (currentPage: number, maxPage?: number) => {
      const nextPage = currentPage + 1;
      if (maxPage && nextPage > maxPage) return;
      updatePage(nextPage);
    },
    [updatePage]
  );

  // Navigate to previous page
  const goToPreviousPage = useCallback(
    (currentPage: number) => {
      const prevPage = currentPage - 1;
      if (prevPage < 1) return;
      updatePage(prevPage);
    },
    [updatePage]
  );

  // Reset to first page (useful when filters change)
  const resetToFirstPage = useCallback(() => {
    updatePage(1);
  }, [updatePage]);

  // Update filters and reset to page 1
  const updateFiltersAndResetPage = useCallback(
    (newFilters: Partial<SearchFilters>) => {
      const params = new URLSearchParams(searchParams);

      // Remove page parameter
      params.delete("page");

      // Update filter parameters
      Object.entries(newFilters).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") {
          params.delete(key);
        } else if (Array.isArray(value)) {
          params.delete(key);
          if (value.length > 0) {
            value.forEach((v) => params.append(key, v.toString()));
          }
        } else {
          params.set(key, value.toString());
        }
      });

      const newUrl = `${pathname}${params.toString() ? `?${params.toString()}` : ""}`;
      router.push(newUrl, { scroll: false });
    },
    [router, searchParams, pathname]
  );

  // Get all current URL parameters as an object
  const getCurrentParams = useCallback((): Record<
    string,
    string | string[]
  > => {
    const params: Record<string, string | string[]> = {};

    searchParams.forEach((value, key) => {
      if (params[key]) {
        // Convert to array if multiple values exist
        if (Array.isArray(params[key])) {
          (params[key] as string[]).push(value);
        } else {
          params[key] = [params[key] as string, value];
        }
      } else {
        params[key] = value;
      }
    });

    return params;
  }, [searchParams]);

  // Check if we're on the first page
  const isFirstPage = useMemo(() => {
    return getCurrentPage() === 1;
  }, [getCurrentPage]);

  // Build URL for a specific page (useful for prefetching)
  const buildPageUrl = useCallback(
    (page: number): string => {
      const params = new URLSearchParams(searchParams);

      if (page <= 1) {
        params.delete("page");
      } else {
        params.set("page", page.toString());
      }

      return `${pathname}${params.toString() ? `?${params.toString()}` : ""}`;
    },
    [searchParams, pathname]
  );

  // Handle invalid page numbers by redirecting to valid page
  const handleInvalidPage = useCallback(
    (currentPage: number, maxPage: number) => {
      if (currentPage > maxPage && maxPage > 0) {
        // Redirect to last valid page
        updatePage(maxPage);
        return maxPage;
      } else if (currentPage < 1) {
        // Redirect to first page
        updatePage(1);
        return 1;
      }
      return currentPage;
    },
    [updatePage]
  );

  return {
    getCurrentPage,
    updatePage,
    goToPage,
    goToNextPage,
    goToPreviousPage,
    resetToFirstPage,
    updateFiltersAndResetPage,
    getCurrentParams,
    buildPageUrl,
    handleInvalidPage,
    isFirstPage,
  };
}

// Hook for managing filter-specific URL parameters
export function useFilterRouter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // Parse search filters from URL
  const getFiltersFromUrl = useCallback((): Partial<SearchFilters> => {
    const filters: Partial<SearchFilters> = {};

    // Location
    const location = searchParams.get("location");
    if (location) filters.location = location;

    // Price range
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    if (minPrice) filters.minPrice = parseInt(minPrice, 10);
    if (maxPrice) filters.maxPrice = parseInt(maxPrice, 10);

    // Guests
    const guests = searchParams.get("guests");
    const adults = searchParams.get("adults");
    const children = searchParams.get("children");
    const infants = searchParams.get("infants");
    const pets = searchParams.get("pets");

    if (guests) filters.guests = parseInt(guests, 10);
    if (adults) filters.adults = parseInt(adults, 10);
    if (children) filters.children = parseInt(children, 10);
    if (infants) filters.infants = parseInt(infants, 10);
    if (pets) filters.pets = parseInt(pets, 10);

    // Dates
    const checkIn = searchParams.get("checkIn");
    const checkOut = searchParams.get("checkOut");
    if (checkIn) filters.checkIn = checkIn;
    if (checkOut) filters.checkOut = checkOut;

    // Rooms
    const bedrooms = searchParams.get("bedrooms");
    const bathrooms = searchParams.get("bathrooms");
    if (bedrooms) filters.bedrooms = parseInt(bedrooms, 10);
    if (bathrooms) filters.bathrooms = parseInt(bathrooms, 10);

    // Property types
    const propertyTypes = searchParams.getAll("propertyType");
    if (propertyTypes.length > 0) {
      filters.propertyTypes = propertyTypes as PropertyType[];
    }

    // Boolean filters
    const instantBook = searchParams.get("instantBook");
    const superhost = searchParams.get("superhost");
    if (instantBook === "true") filters.instantBook = true;
    if (superhost === "true") filters.superhost = true;

    // Sorting
    const sortBy = searchParams.get("sortBy");
    if (sortBy)
      filters.sortBy = sortBy as
        | "relevance"
        | "price_low"
        | "price_high"
        | "rating"
        | "newest";

    return filters;
  }, [searchParams]);

  // Update filters in URL
  const updateFilters = useCallback(
    (newFilters: Partial<SearchFilters>, resetPage: boolean = true) => {
      const params = new URLSearchParams(searchParams);

      // Reset page if requested
      if (resetPage) {
        params.delete("page");
      }

      // Update each filter parameter
      Object.entries(newFilters).forEach(([key, value]) => {
        // Remove existing parameters for this key
        params.delete(key);

        if (value === undefined || value === null || value === "") {
          // Skip empty values
          return;
        }

        if (Array.isArray(value)) {
          // Handle array values (like propertyTypes)
          value.forEach((v) => {
            if (v !== undefined && v !== null && v !== "") {
              params.append(key, v.toString());
            }
          });
        } else if (typeof value === "boolean") {
          // Handle boolean values
          if (value) {
            params.set(key, "true");
          }
        } else {
          // Handle string/number values
          params.set(key, value.toString());
        }
      });

      const newUrl = `${pathname}${params.toString() ? `?${params.toString()}` : ""}`;
      router.push(newUrl, { scroll: false });
    },
    [router, searchParams, pathname]
  );

  return {
    getFiltersFromUrl,
    updateFilters,
  };
}
