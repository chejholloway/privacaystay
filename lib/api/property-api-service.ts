/**
 * Property API Service for TanStack Query integration
 * Handles property search, details, and availability with proper error handling and caching
 */

import {
  BaseAPIService,
  APIError,
  PaginatedResponse,
  APIResponse,
} from "./base-api-service";
import { supabase } from "@/lib/supabase";
import type { PostgrestFilterBuilder } from "@supabase/supabase-js";
import {
  Property,
  SearchFilters,
  AvailabilityResponse,
  PriceBreakdown,
} from "@/types";

type PropertyQueryBuilder = PostgrestFilterBuilder<any, any, any, any>;

// Property search parameters interface
export interface PropertySearchParams {
  filters: SearchFilters;
  page?: number;
  limit?: number;
  includeUnavailable?: boolean;
}

// Property search response interface
export interface PropertySearchResponse extends PaginatedResponse<Property> {
  searchId: string;
  suggestions?: string[];
}

// Property availability parameters
export interface AvailabilityParams {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guests?: number;
}

// Property suggestions parameters
export interface SuggestionsParams {
  query: string;
  limit?: number;
}

/**
 * Property API Service class
 * Extends BaseAPIService with property-specific functionality
 */
export class PropertyAPIService extends BaseAPIService {
  /**
   * Search properties with advanced filtering and pagination
   */
  static async searchProperties(
    params: PropertySearchParams
  ): Promise<PropertySearchResponse> {
    const {
      filters,
      page = 1,
      limit = 20,
      includeUnavailable = false,
    } = params;

    // Validate pagination parameters
    this.validatePagination(page, limit);

    // Validate search filters
    this.validateSearchFilters(filters);

    const startTime = Date.now();

    try {
      // Build Supabase query
      let query = supabase.from("properties").select(
        `
          *,
          host:users!properties_host_id_fkey(id, full_name, avatar_url, is_host),
          reviews:reviews!reviews_property_id_fkey(rating)
        `,
        { count: "exact" }
      );

      // Apply filters
      query = this.applySearchFilters(query, filters);

      // Apply availability filter if dates are provided
      if (filters.checkIn && filters.checkOut && !includeUnavailable) {
        query = this.applyAvailabilityFilter(
          query,
          filters.checkIn,
          filters.checkOut
        );
      }

      // Apply sorting
      query = this.applySorting(query, filters.sortBy || "relevance");

      // Apply pagination
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      // Transform and enhance property data
      const enhancedProperties = this.enhancePropertyData(data || [], filters);

      const executionTime = Date.now() - startTime;

      // Generate search ID for tracking
      const searchId = this.generateSearchId(filters, page, limit);

      const paginatedResponse = this.transformPaginatedResponse(
        enhancedProperties,
        count || 0,
        page,
        limit,
        executionTime
      );

      return {
        ...paginatedResponse,
        searchId,
      } as PropertySearchResponse;
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Get property details by ID
   */
  static async getPropertyDetails(
    propertyId: string
  ): Promise<APIResponse<Property>> {
    if (!propertyId) {
      throw new APIError("Property ID is required", 400, "MISSING_PROPERTY_ID");
    }

    try {
      const { data, error } = await supabase
        .from("properties")
        .select(
          `
          *,
          host:users!properties_host_id_fkey(*),
          reviews:reviews!reviews_property_id_fkey(
            id, rating, comment, created_at,
            reviewer:users!reviews_reviewer_id_fkey(id, full_name, avatar_url)
          )
        `
        )
        .eq("id", propertyId)
        .eq("is_active", true)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          throw new APIError("Property not found", 404, "PROPERTY_NOT_FOUND");
        }
        throw APIError.fromSupabaseError(error);
      }

      // Calculate average rating
      const enhancedProperty = this.enhancePropertyData([data])[0];

      return {
        data: enhancedProperty,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Check property availability for specific dates
   */
  static async checkAvailability(
    params: AvailabilityParams
  ): Promise<APIResponse<AvailabilityResponse>> {
    const { propertyId, checkIn, checkOut, guests } = params;

    // Validate parameters
    if (!propertyId || !checkIn || !checkOut) {
      throw new APIError(
        "Property ID, check-in, and check-out dates are required",
        400,
        "MISSING_PARAMETERS"
      );
    }

    // Validate dates
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkInDate < today) {
      throw new APIError(
        "Check-in date cannot be in the past",
        400,
        "INVALID_CHECK_IN"
      );
    }

    if (checkOutDate <= checkInDate) {
      throw new APIError(
        "Check-out date must be after check-in date",
        400,
        "INVALID_DATE_RANGE"
      );
    }

    try {
      // Check for existing bookings that conflict
      const { data: conflictingBookings, error: bookingError } = await supabase
        .from("bookings")
        .select("id, check_in, check_out")
        .eq("property_id", propertyId)
        .in("status", ["confirmed", "pending"])
        .or(`and(check_in.lte.${checkOut},check_out.gt.${checkIn})`);

      if (bookingError) {
        throw APIError.fromSupabaseError(bookingError);
      }

      // Check property capacity if guests specified
      if (guests) {
        const { data: property, error: propertyError } = await supabase
          .from("properties")
          .select("max_guests, minimum_stay")
          .eq("id", propertyId)
          .single();

        if (propertyError) {
          throw APIError.fromSupabaseError(propertyError);
        }

        if (guests > property.max_guests) {
          throw new APIError(
            `Property can accommodate maximum ${property.max_guests} guests`,
            400,
            "EXCEEDS_CAPACITY"
          );
        }
      }

      const isAvailable =
        !conflictingBookings || conflictingBookings.length === 0;
      const unavailableDates =
        conflictingBookings?.map((booking) => ({
          start: booking.check_in,
          end: booking.check_out,
        })) || [];

      // Calculate price breakdown if available
      const priceBreakdown = isAvailable
        ? await this.calculatePriceBreakdown(
            propertyId,
            checkIn,
            checkOut,
            guests
          )
        : undefined;

      const availabilityResponse: AvailabilityResponse = {
        available: isAvailable,
        unavailableDates: unavailableDates.map((d) => d.start), // Simplified for interface compatibility
        priceBreakdown,
        minimumStay: 1, // Default, should come from property data
      };

      return {
        data: availabilityResponse,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Get search suggestions based on query
   */
  static async getSearchSuggestions(
    params: SuggestionsParams
  ): Promise<APIResponse<string[]>> {
    const { query, limit = 10 } = params;

    if (!query || query.length < 2) {
      return {
        data: [],
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    }

    try {
      // Search in multiple fields for suggestions
      const { data, error } = await supabase
        .from("properties")
        .select("city, state, country, title")
        .or(
          `city.ilike.%${query}%,state.ilike.%${query}%,country.ilike.%${query}%,title.ilike.%${query}%`
        )
        .eq("is_active", true)
        .limit(limit * 2); // Get more to deduplicate

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      // Extract and deduplicate suggestions
      const suggestions = new Set<string>();

      data?.forEach((property) => {
        if (property.city?.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(`${property.city}, ${property.state}`);
        }
        if (property.state?.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(property.state);
        }
        if (property.country?.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(property.country);
        }
        if (property.title?.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(property.title);
        }
      });

      const uniqueSuggestions = Array.from(suggestions).slice(0, limit);

      return {
        data: uniqueSuggestions,
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    } catch (_error) {
      // Don't throw for suggestions - return empty array
      // Warning: "Failed to fetch search suggestions:", error
      return {
        data: [],
        status: 200,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };
    }
  }

  /**
   * Prefetch property data for performance optimization
   */
  static async prefetchProperty(propertyId: string): Promise<void> {
    try {
      await this.getPropertyDetails(propertyId);
    } catch (_error) {
      // Silently fail for prefetch operations
      // Warning: "Failed to prefetch property:", propertyId, error
    }
  }

  // Private helper methods

  /**
   * Validate search filters
   */
  private static validateSearchFilters(filters: SearchFilters): void {
    const totalGuests =
      (filters.adults || 0) + (filters.children || 0) + (filters.infants || 0);

    if (totalGuests < 1) {
      throw new APIError(
        "At least 1 guest is required",
        400,
        "INVALID_GUEST_COUNT"
      );
    }

    if (totalGuests > 20) {
      throw new APIError(
        "Maximum 20 guests allowed",
        400,
        "EXCEEDS_MAX_GUESTS"
      );
    }

    if (
      filters.minPrice &&
      filters.maxPrice &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new APIError(
        "Minimum price cannot be greater than maximum price",
        400,
        "INVALID_PRICE_RANGE"
      );
    }
  }

  /**
   * Apply search filters to Supabase query
   */
  private static applySearchFilters<T extends PropertyQueryBuilder>(
    query: T,
    filters: SearchFilters
  ): T {
    // Location filter
    if (filters.location) {
      query = query.or(
        `city.ilike.%${filters.location}%,state.ilike.%${filters.location}%,country.ilike.%${filters.location}%`
      );
    }

    // Guest capacity filter
    const totalGuests =
      (filters.adults || 0) + (filters.children || 0) + (filters.infants || 0);
    if (totalGuests > 0) {
      query = query.gte("max_guests", totalGuests);
    }

    // Price range filter
    if (filters.minPrice) {
      query = query.gte("price_per_night", filters.minPrice);
    }
    if (filters.maxPrice) {
      query = query.lte("price_per_night", filters.maxPrice);
    }

    // Property type filter
    if (filters.propertyTypes && filters.propertyTypes.length > 0) {
      query = query.in("property_type", filters.propertyTypes);
    }

    // Bedrooms filter
    if (filters.bedrooms) {
      query = query.gte("bedrooms", filters.bedrooms);
    }

    // Bathrooms filter
    if (filters.bathrooms) {
      query = query.gte("bathrooms", filters.bathrooms);
    }

    // Instant book filter
    if (filters.instantBook) {
      query = query.eq("instant_book", true);
    }

    // Active properties only
    query = query.eq("is_active", true);

    return query;
  }

  /**
   * Apply availability filter to query
   */
  private static applyAvailabilityFilter<T extends PropertyQueryBuilder>(
    query: T,
    _checkIn: string,
    _checkOut: string
  ): T {
    // This would typically involve a more complex subquery
    // For now, we'll handle availability checking separately
    return query;
  }

  /**
   * Apply sorting to query
   */
  private static applySorting<T extends PropertyQueryBuilder>(
    query: T,
    sortBy: string
  ): T {
    switch (sortBy) {
      case "price_low":
        return query.order("price_per_night", { ascending: true });
      case "price_high":
        return query.order("price_per_night", { ascending: false });
      case "newest":
        return query.order("created_at", { ascending: false });
      case "rating":
        // Would need to join with reviews for average rating
        return query.order("created_at", { ascending: false });
      case "relevance":
      default:
        return query.order("created_at", { ascending: false });
    }
  }

  /**
   * Enhance property data with calculated fields
   */
  private static enhancePropertyData(
    properties: Array<Property & { reviews?: Array<{ rating: number }> }>,
    _filters?: SearchFilters
  ): Property[] {
    return properties.map((property) => {
      // Calculate average rating
      const reviews = property.reviews || [];
      const averageRating =
        reviews.length > 0
          ? reviews.reduce(
              (sum: number, review: unknown) =>
                sum + (review as { rating: number }).rating,
              0
            ) / reviews.length
          : null;

      return {
        ...property,
        average_rating: averageRating,
        review_count: reviews.length,
        // Add other calculated fields as needed
      };
    });
  }

  /**
   * Calculate price breakdown for booking
   */
  private static async calculatePriceBreakdown(
    propertyId: string,
    checkIn: string,
    checkOut: string,
    _guests?: number
  ): Promise<PriceBreakdown | undefined> {
    try {
      const { data: property, error } = await supabase
        .from("properties")
        .select("price_per_night, cleaning_fee, service_fee_percentage")
        .eq("id", propertyId)
        .single();

      if (error || !property) {
        return undefined;
      }

      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);
      const totalNights = Math.ceil(
        (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      const baseTotal = property.price_per_night * totalNights;
      const cleaningFee = property.cleaning_fee || 0;
      const serviceFeePercentage = property.service_fee_percentage || 0;
      const serviceFee = baseTotal * (serviceFeePercentage / 100);
      const taxes = (baseTotal + cleaningFee + serviceFee) * 0.1; // 10% tax rate
      const totalPrice = baseTotal + cleaningFee + serviceFee + taxes;

      return {
        totalNights,
        baseTotal,
        cleaningFee,
        serviceFee,
        taxes,
        totalPrice,
        pricePerNight: property.price_per_night,
      };
    } catch (_error) {
      // Warning: "Failed to calculate price breakdown:", error
      return undefined;
    }
  }

  /**
   * Generate unique search ID for tracking
   */
  private static generateSearchId(
    filters: SearchFilters,
    page: number,
    limit: number
  ): string {
    const searchData = { filters, page, limit, timestamp: Date.now() };
    return btoa(JSON.stringify(searchData))
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 16);
  }
}
