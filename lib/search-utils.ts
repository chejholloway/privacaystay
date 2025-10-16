// Search utility functions

import {
  SearchFilters,
  MapBounds,
  PropertyMarker,
  PriceBreakdown,
} from "@/types";
import { DEFAULT_SEARCH_FILTERS, SEARCH_VALIDATION } from "@/types/search";
import { Property } from "@/types";

/**
 * Validates search filters and returns validation errors
 */
export function validateSearchFilters(
  filters: Partial<SearchFilters>
): string[] {
  const errors: string[] = [];

  // Validate location
  if (
    filters.location &&
    filters.location.length < SEARCH_VALIDATION.location.minLength
  ) {
    errors.push("Location must be at least 2 characters long");
  }

  // Validate guest count
  const totalGuests =
    (filters.adults || 0) + (filters.children || 0) + (filters.infants || 0);
  if (totalGuests < SEARCH_VALIDATION.guests.min) {
    errors.push("At least 1 guest is required");
  }
  if (totalGuests > SEARCH_VALIDATION.guests.max) {
    errors.push(`Maximum ${SEARCH_VALIDATION.guests.max} guests allowed`);
  }

  // Validate price range
  if (filters.minPrice && filters.minPrice < SEARCH_VALIDATION.price.min) {
    errors.push("Minimum price cannot be negative");
  }
  if (filters.maxPrice && filters.maxPrice > SEARCH_VALIDATION.price.max) {
    errors.push(`Maximum price cannot exceed $${SEARCH_VALIDATION.price.max}`);
  }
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

    const daysDiff = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysDiff > SEARCH_VALIDATION.dateRange.maxDays) {
      errors.push(
        `Stay cannot exceed ${SEARCH_VALIDATION.dateRange.maxDays} days`
      );
    }
  }

  return errors;
}

/**
 * Merges search filters with defaults
 */
export function mergeSearchFilters(
  filters: Partial<SearchFilters>
): SearchFilters {
  return {
    ...DEFAULT_SEARCH_FILTERS,
    ...filters,
  };
}

/**
 * Converts search filters to URL search params
 */
export function filtersToSearchParams(filters: SearchFilters): URLSearchParams {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          params.set(key, value.join(","));
        }
      } else {
        params.set(key, String(value));
      }
    }
  });

  return params;
}

/**
 * Converts URL search params to search filters
 */
export function searchParamsToFilters(
  params: URLSearchParams
): Partial<SearchFilters> {
  const filters: Partial<SearchFilters> = {};

  params.forEach((value, key) => {
    switch (key) {
      case "guests":
      case "adults":
      case "children":
      case "infants":
      case "pets":
      case "bedrooms":
      case "bathrooms":
      case "minPrice":
      case "maxPrice":
      case "radius":
      case "latitude":
      case "longitude":
        filters[key as keyof SearchFilters] = parseInt(value, 10) as any;
        break;

      case "flexibleDates":
      case "instantBook":
      case "superhost":
        (filters as any)[key] = value === "true";
        break;

      case "propertyTypes":
      case "essentials":
      case "features":
      case "locationFeatures":
      case "safety":
      case "accessibility":
      case "languages":
        filters[key as keyof SearchFilters] = value.split(",") as any;
        break;

      default:
        (filters as any)[key] = value;
    }
  });

  return filters;
}

/**
 * Calculates distance between two coordinates in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Checks if a point is within map bounds
 */
export function isPointInBounds(
  lat: number,
  lng: number,
  bounds: MapBounds
): boolean {
  return (
    lat >= bounds.south &&
    lat <= bounds.north &&
    lng >= bounds.west &&
    lng <= bounds.east
  );
}

/**
 * Calculates map bounds from center point and radius
 */
export function calculateBoundsFromRadius(
  centerLat: number,
  centerLng: number,
  radiusKm: number
): MapBounds {
  const latDelta = radiusKm / 111; // Approximate km per degree latitude
  const lngDelta = radiusKm / (111 * Math.cos(toRadians(centerLat)));

  return {
    north: centerLat + latDelta,
    south: centerLat - latDelta,
    east: centerLng + lngDelta,
    west: centerLng - lngDelta,
  };
}

/**
 * Converts properties to map markers
 */
export function propertiesToMarkers(properties: Property[]): PropertyMarker[] {
  return properties
    .filter((property) => property.latitude && property.longitude)
    .map((property) => ({
      id: property.id,
      latitude: property.latitude!,
      longitude: property.longitude!,
      price: property.price_per_night,
      title: property.title,
      image: (property.images as string[])?.[0] || "",
      rating: property.average_rating || undefined,
      isAvailable: property.is_active,
    }));
}

/**
 * Calculates price breakdown for a stay
 */
export function calculatePriceBreakdown(
  basePrice: number,
  nights: number,
  cleaningFee: number = 0,
  serviceFeePercentage: number = 0,
  taxPercentage: number = 0
): PriceBreakdown {
  const baseTotal = basePrice * nights;
  const serviceFee = baseTotal * (serviceFeePercentage / 100);
  const subtotal = baseTotal + cleaningFee + serviceFee;
  const taxes = subtotal * (taxPercentage / 100);
  const totalPrice = subtotal + taxes;

  return {
    totalNights: nights,
    baseTotal,
    cleaningFee,
    serviceFee,
    taxes,
    totalPrice,
    pricePerNight: basePrice,
  };
}

/**
 * Formats price for display
 */
export function formatPrice(price: number, currency: string = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Calculates nights between two dates
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Generates a unique search ID
 */
export function generateSearchId(): string {
  return `search_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Debounces a function call
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Throttles a function call
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Creates a cache key from search filters
 */
export function createCacheKey(filters: SearchFilters): string {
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

  return btoa(JSON.stringify(sortedFilters));
}

/**
 * Checks if two filter objects are equal
 */
export function areFiltersEqual(
  filters1: SearchFilters,
  filters2: SearchFilters
): boolean {
  return createCacheKey(filters1) === createCacheKey(filters2);
}

/**
 * Gets popular amenities from a list
 */
export function getPopularAmenities(amenities: string[]): string[] {
  const popularAmenityIds = [
    "wifi",
    "kitchen",
    "air_conditioning",
    "pool",
    "parking",
    "tv",
    "washer",
    "hot_tub",
    "fireplace",
    "gym",
  ];

  return amenities.filter((amenity) =>
    popularAmenityIds.includes(amenity.toLowerCase().replace(/\s+/g, "_"))
  );
}
