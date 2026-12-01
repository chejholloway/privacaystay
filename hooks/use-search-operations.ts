// Advanced search operations hook

import { useCallback, useMemo } from "react";
import { useSearch } from "@/contexts/search-context";
import { PropertyMarker, PropertyType, SearchFilters } from "@/types/search";
import { Property } from "@/types";
import {
  propertiesToMarkers,
  calculateDistance,
  formatPrice,
  calculateNights,
  calculatePriceBreakdown,
} from "@/lib/search-utils";

export function useSearchOperations() {
  const search = useSearch();

  // Quick filter applications
  const applyQuickFilter = useCallback(
    (filterType: string, value: unknown) => {
      switch (filterType) {
        case "price_range": {
          const range = value as { min: number; max: number };
          search.updateFilters({
            minPrice: range.min,
            maxPrice: range.max,
          });
          break;
        }

        case "property_type":
          search.updateFilters({
            propertyTypes: [value as PropertyType],
          });
          break;

        case "instant_book":
          search.updateFilters({
            instantBook: true,
          });
          break;

        case "superhost":
          search.updateFilters({
            superhost: true,
          });
          break;

        default:
          break;
      }
    },
    [search]
  );

  // Location-based search
  const searchByLocation = useCallback(
    async (location: string) => {
      search.updateFilters({ location });
      await search.search();
    },
    [search]
  );

  // Date-based search
  const searchByDates = useCallback(
    async (checkIn: string, checkOut: string) => {
      search.updateFilters({ checkIn, checkOut });
      await search.search();
    },
    [search]
  );

  // Guest count search
  const searchByGuests = useCallback(
    async (adults: number, children: number = 0, infants: number = 0) => {
      const guests = adults + children + infants;
      search.updateFilters({ guests, adults, children, infants });
      await search.search();
    },
    [search]
  );

  // Price range search
  const searchByPriceRange = useCallback(
    async (minPrice: number, maxPrice: number) => {
      search.updateFilters({ minPrice, maxPrice });
      await search.search();
    },
    [search]
  );

  // Amenity-based search
  const searchByAmenities = useCallback(
    async (amenities: string[], category: string = "essentials") => {
      const filterUpdate: Partial<SearchFilters> = {};
      const amenityKey = category as
        | "essentials"
        | "features"
        | "locationFeatures"
        | "safety"
        | "accessibility";
      filterUpdate[amenityKey] = amenities;
      search.updateFilters(filterUpdate);
      await search.search();
    },
    [search]
  );

  // Convert properties to map markers
  const mapMarkers = useMemo((): PropertyMarker[] => {
    return propertiesToMarkers(search.state.results);
  }, [search.state.results]);

  // Get filtered results based on current view
  const filteredResults = useMemo(() => {
    let results = search.state.results;

    // Apply client-side filters if needed
    if (search.state.mapBounds) {
      results = results.filter((property) => {
        if (!property.latitude || !property.longitude) return false;

        const bounds = search.state.mapBounds!;
        return (
          property.latitude >= bounds.south &&
          property.latitude <= bounds.north &&
          property.longitude >= bounds.west &&
          property.longitude <= bounds.east
        );
      });
    }

    return results;
  }, [search.state.results, search.state.mapBounds]);

  // Calculate distance from search center
  const resultsWithDistance = useMemo(() => {
    if (!search.state.filters.latitude || !search.state.filters.longitude) {
      return filteredResults;
    }

    return filteredResults.map((property) => ({
      ...property,
      distanceFromSearch:
        property.latitude && property.longitude
          ? calculateDistance(
              search.state.filters.latitude!,
              search.state.filters.longitude!,
              property.latitude,
              property.longitude
            )
          : undefined,
    }));
  }, [
    filteredResults,
    search.state.filters.latitude,
    search.state.filters.longitude,
  ]);

  // Get price breakdown for current search
  const getPriceBreakdown = useCallback(
    (property: Property) => {
      if (!search.state.filters.checkIn || !search.state.filters.checkOut) {
        return null;
      }

      const nights = calculateNights(
        search.state.filters.checkIn,
        search.state.filters.checkOut
      );

      return calculatePriceBreakdown(
        property.price_per_night,
        nights,
        0, // cleaning fee - would come from property data
        0, // service fee - would come from property data
        0 // tax - would be calculated based on location
      );
    },
    [search.state.filters.checkIn, search.state.filters.checkOut]
  );

  // Format property price for display
  const formatPropertyPrice = useCallback(
    (property: Property) => {
      if (
        search.state.filters.priceType === "total_trip" &&
        search.state.filters.checkIn &&
        search.state.filters.checkOut
      ) {
        const breakdown = getPriceBreakdown(property);
        return breakdown
          ? formatPrice(breakdown.totalPrice)
          : formatPrice(property.price_per_night);
      }

      return formatPrice(property.price_per_night);
    },
    [
      search.state.filters.priceType,
      search.state.filters.checkIn,
      search.state.filters.checkOut,
      getPriceBreakdown,
    ]
  );

  // Check if property matches current filters
  const propertyMatchesFilters = useCallback(
    (property: Property): boolean => {
      const filters = search.state.filters;

      // Check guest capacity
      if (filters.guests > property.max_guests) return false;

      // Check bedrooms
      if (filters.bedrooms && property.bedrooms < filters.bedrooms)
        return false;

      // Check bathrooms
      if (filters.bathrooms && property.bathrooms < filters.bathrooms)
        return false;

      // Check property type
      if (filters.propertyTypes && filters.propertyTypes.length > 0) {
        if (
          !property.property_type ||
          !filters.propertyTypes.includes(
            property.property_type as PropertyType
          )
        ) {
          return false;
        }
      }

      // Check instant book
      if (filters.instantBook && !property.instant_book) return false;

      // Check price range
      if (filters.minPrice && property.price_per_night < filters.minPrice)
        return false;
      if (filters.maxPrice && property.price_per_night > filters.maxPrice)
        return false;

      // Check amenities
      const propertyAmenities = (property.amenities as string[]) || [];

      if (filters.essentials && filters.essentials.length > 0) {
        const hasAllEssentials = filters.essentials.every((amenity) =>
          propertyAmenities.some((pa) =>
            pa.toLowerCase().includes(amenity.toLowerCase())
          )
        );
        if (!hasAllEssentials) return false;
      }

      return true;
    },
    [search.state.filters]
  );

  // Get search suggestions based on current input
  const getSearchSuggestions = useCallback(
    (query: string): string[] => {
      if (!query || query.length < 2) return [];

      const suggestions = new Set<string>();

      // Add suggestions from search history
      search.state.searchHistory.forEach((filters) => {
        if (
          filters.location &&
          filters.location.toLowerCase().includes(query.toLowerCase())
        ) {
          suggestions.add(filters.location);
        }
      });

      // Add suggestions from current results
      search.state.results.forEach((property) => {
        [property.city, property.state, property.country].forEach(
          (location) => {
            if (
              location &&
              location.toLowerCase().includes(query.toLowerCase())
            ) {
              suggestions.add(`${property.city}, ${property.state}`);
            }
          }
        );
      });

      return Array.from(suggestions).slice(0, 5);
    },
    [search.state.searchHistory, search.state.results]
  );

  // Get popular searches
  const getPopularSearches = useCallback((): Partial<SearchFilters>[] => {
    // This would typically come from analytics data
    return [
      { location: "San Francisco, CA", guests: 2 },
      { location: "New York, NY", guests: 1 },
      { location: "Los Angeles, CA", guests: 4 },
      { location: "Miami, FL", guests: 2 },
      { location: "Seattle, WA", guests: 2 },
    ];
  }, []);

  // Clear all filters except essential ones
  const clearNonEssentialFilters = useCallback(() => {
    const essentialFilters = {
      location: search.state.filters.location,
      checkIn: search.state.filters.checkIn,
      checkOut: search.state.filters.checkOut,
      guests: search.state.filters.guests,
      adults: search.state.filters.adults,
      children: search.state.filters.children,
      infants: search.state.filters.infants,
      pets: search.state.filters.pets,
    };

    search.updateFilters({
      ...search.state.filters,
      ...essentialFilters,
      minPrice: undefined,
      maxPrice: undefined,
      bedrooms: undefined,
      bathrooms: undefined,
      propertyTypes: undefined,
      instantBook: false,
      superhost: false,
      essentials: undefined,
      features: undefined,
      locationFeatures: undefined,
      safety: undefined,
      accessibility: undefined,
    });
  }, [search]);

  // Get filter summary for display
  const getFilterSummary = useCallback((): string[] => {
    const filters = search.state.filters;
    const summary: string[] = [];

    if (filters.location) {
      summary.push(filters.location);
    }

    if (filters.checkIn && filters.checkOut) {
      const nights = calculateNights(filters.checkIn, filters.checkOut);
      summary.push(`${nights} night${nights !== 1 ? "s" : ""}`);
    }

    if (filters.guests > 1) {
      summary.push(`${filters.guests} guests`);
    }

    if (filters.minPrice || filters.maxPrice) {
      if (filters.minPrice && filters.maxPrice) {
        summary.push(
          `${formatPrice(filters.minPrice)} - ${formatPrice(filters.maxPrice)}`
        );
      } else if (filters.minPrice) {
        summary.push(`From ${formatPrice(filters.minPrice)}`);
      } else if (filters.maxPrice) {
        summary.push(`Up to ${formatPrice(filters.maxPrice)}`);
      }
    }

    if (filters.propertyTypes && filters.propertyTypes.length > 0) {
      summary.push(filters.propertyTypes.join(", "));
    }

    if (filters.instantBook) {
      summary.push("Instant Book");
    }

    if (filters.superhost) {
      summary.push("Superhost");
    }

    return summary;
  }, [search.state.filters]);

  return {
    // Search operations
    applyQuickFilter,
    searchByLocation,
    searchByDates,
    searchByGuests,
    searchByPriceRange,
    searchByAmenities,

    // Data transformations
    mapMarkers,
    filteredResults,
    resultsWithDistance,

    // Utilities
    getPriceBreakdown,
    formatPropertyPrice,
    propertyMatchesFilters,
    getSearchSuggestions,
    getPopularSearches,
    clearNonEssentialFilters,
    getFilterSummary,

    // State shortcuts
    isSearching: search.isLoading,
    hasResults: search.state.results.length > 0,
    resultCount: search.state.results.length,
    hasFilters: Object.keys(search.state.filters).some((key) => {
      const value = (
        search.state.filters as unknown as Record<string, unknown>
      )[key];
      return (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        (!Array.isArray(value) || value.length > 0)
      );
    }),
  };
}
