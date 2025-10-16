// Availability checking service

import { supabase } from "@/lib/supabase";
import { AvailabilityResponse, PriceBreakdown } from "@/types";
import { calculateNights, calculatePriceBreakdown } from "@/lib/search-utils";

interface PropertyWithPricing {
  id: string;
  host_id: string;
  title: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  latitude?: number | null;
  longitude?: number | null;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  images: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  host?: any;
  average_rating?: number;
  review_count?: number;
  minimum_stay?: number;
  maximum_stay?: number;
  base_price?: number;
  cleaning_fee?: number;
  service_fee_percentage?: number;
}

interface DatabasePriceResponse {
  total_nights: number;
  base_total: number;
  cleaning_fee: number;
  service_fee: number;
  total_price: number;
}

export interface AvailabilityCheck {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export interface DateSuggestion {
  checkIn: string;
  checkOut: string;
  price: number;
  available: boolean;
  reason?: string;
}

export class AvailabilityService {
  /**
   * Check if a property is available for specific dates
   */
  static async checkAvailability({
    propertyId,
    checkIn,
    checkOut,
    guests,
  }: AvailabilityCheck): Promise<AvailabilityResponse> {
    try {
      // Get property details
      const { data: property, error: propertyError } = await supabase
        .from("properties")
        .select(
          `
          *,
          host:profiles!properties_host_id_fkey(id, full_name)
        `
        )
        .eq("id", propertyId)
        .eq("is_active", true)
        .single();

      if (propertyError || !property) {
        throw new Error("Property not found");
      }

      const typedProperty = property as PropertyWithPricing;

      // Check guest capacity
      if (typedProperty.max_guests < guests) {
        return {
          available: false,
          unavailableDates: [],
          minimumStay: typedProperty.minimum_stay || 1,
        };
      }

      // Check minimum stay requirement
      const nights = calculateNights(checkIn, checkOut);
      const minimumStay = typedProperty.minimum_stay || 1;

      if (nights < minimumStay) {
        return {
          available: false,
          unavailableDates: [],
          minimumStay,
        };
      }

      // Check maximum stay if set
      if (typedProperty.maximum_stay && nights > typedProperty.maximum_stay) {
        return {
          available: false,
          unavailableDates: [],
          minimumStay,
        };
      }

      // Check for booking conflicts
      const bookingConflicts = await this.checkBookingConflicts(
        propertyId,
        checkIn,
        checkOut
      );

      // Check availability calendar
      const calendarConflicts = await this.checkCalendarAvailability(
        propertyId,
        checkIn,
        checkOut
      );

      const allUnavailableDates = [...bookingConflicts, ...calendarConflicts];

      const isAvailable = allUnavailableDates.length === 0;

      if (!isAvailable) {
        return {
          available: false,
          unavailableDates: Array.from(new Set(allUnavailableDates)).sort(),
          minimumStay,
        };
      }

      // Calculate price breakdown
      const priceBreakdown = await this.calculatePriceBreakdown(
        typedProperty,
        checkIn,
        checkOut
      );

      return {
        available: true,
        unavailableDates: [],
        priceBreakdown,
        minimumStay,
      };
    } catch (error) {
      console.error("Availability check error:", error);
      throw error;
    }
  }

  /**
   * Check for booking conflicts
   */
  private static async checkBookingConflicts(
    propertyId: string,
    checkIn: string,
    checkOut: string
  ): Promise<string[]> {
    const { data: conflictingBookings, error } = await supabase
      .from("bookings")
      .select("check_in, check_out")
      .eq("property_id", propertyId)
      .in("status", ["confirmed", "pending"])
      .not("check_out", "lte", checkIn)
      .not("check_in", "gte", checkOut);

    if (error) {
      console.error("Booking conflict check error:", error);
      return [];
    }

    const unavailableDates: string[] = [];

    (conflictingBookings || []).forEach((booking) => {
      const start = new Date(booking.check_in);
      const end = new Date(booking.check_out);

      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        unavailableDates.push(d.toISOString().split("T")[0]);
      }
    });

    return unavailableDates;
  }

  /**
   * Check availability calendar
   */
  private static async checkCalendarAvailability(
    propertyId: string,
    checkIn: string,
    checkOut: string
  ): Promise<string[]> {
    const { data: unavailableDates, error } = await supabase
      .from("property_availability")
      .select("date")
      .eq("property_id", propertyId)
      .gte("date", checkIn)
      .lt("date", checkOut)
      .eq("is_available", false);

    if (error) {
      console.error("Calendar availability check error:", error);
      return [];
    }

    return (unavailableDates || []).map((item) => item.date);
  }

  /**
   * Calculate price breakdown for the stay
   */
  private static async calculatePriceBreakdown(
    property: PropertyWithPricing,
    checkIn: string,
    checkOut: string
  ): Promise<PriceBreakdown> {
    try {
      // Try to use database function for accurate pricing
      const { data: priceData, error } = await supabase.rpc(
        "get_property_price_for_dates",
        {
          property_uuid: property.id,
          check_in_date: checkIn,
          check_out_date: checkOut,
        }
      );

      if (!error && priceData && priceData.length > 0) {
        const price = priceData[0] as DatabasePriceResponse;
        return {
          totalNights: price.total_nights,
          baseTotal: price.base_total,
          cleaningFee: price.cleaning_fee,
          serviceFee: price.service_fee,
          taxes: 0, // Would be calculated based on location
          totalPrice: price.total_price,
          pricePerNight: price.base_total / price.total_nights,
        };
      }
    } catch (error) {
      console.error("Database price calculation failed:", error);
    }

    // Fallback to client-side calculation
    const nights = calculateNights(checkIn, checkOut);
    const basePrice = property.base_price || property.price_per_night;

    return calculatePriceBreakdown(
      basePrice,
      nights,
      property.cleaning_fee || 0,
      property.service_fee_percentage || 0,
      0 // tax percentage
    );
  }

  /**
   * Get alternative date suggestions when dates are unavailable
   */
  static async getDateSuggestions(
    propertyId: string,
    originalCheckIn: string,
    originalCheckOut: string,
    guests: number,
    flexibleDays: number = 3
  ): Promise<DateSuggestion[]> {
    const suggestions: DateSuggestion[] = [];
    const originalNights = calculateNights(originalCheckIn, originalCheckOut);

    try {
      // Get property details for minimum stay
      const { data: property } = await supabase
        .from("properties")
        .select("minimum_stay, maximum_stay, price_per_night")
        .eq("id", propertyId)
        .single();

      if (!property) {
        return suggestions;
      }

      const minimumStay = property.minimum_stay || 1;
      const nights = Math.max(originalNights, minimumStay);

      // Generate date alternatives
      const originalStart = new Date(originalCheckIn);
      const searchRanges = [
        // Earlier dates
        { start: -flexibleDays * 2, end: -1 },
        // Later dates
        { start: 1, end: flexibleDays * 2 },
        // Shorter stays (if original was longer than minimum)
        { start: 0, end: 0, nights: minimumStay },
        // Longer stays
        { start: 0, end: 0, nights: nights + 1 },
        { start: 0, end: 0, nights: nights + 2 },
      ];

      for (const range of searchRanges) {
        for (let dayOffset = range.start; dayOffset <= range.end; dayOffset++) {
          const checkInDate = new Date(originalStart);
          checkInDate.setDate(checkInDate.getDate() + dayOffset);

          const checkOutDate = new Date(checkInDate);
          const stayNights = range.nights || nights;
          checkOutDate.setDate(checkOutDate.getDate() + stayNights);

          // Skip if in the past
          if (checkInDate < new Date()) {
            continue;
          }

          const checkInStr = checkInDate.toISOString().split("T")[0];
          const checkOutStr = checkOutDate.toISOString().split("T")[0];

          // Check availability for these dates
          try {
            const availability = await this.checkAvailability({
              propertyId,
              checkIn: checkInStr,
              checkOut: checkOutStr,
              guests,
            });

            let reason = "";
            if (dayOffset < 0) {
              reason = `${Math.abs(dayOffset)} days earlier`;
            } else if (dayOffset > 0) {
              reason = `${dayOffset} days later`;
            } else if (stayNights !== originalNights) {
              reason =
                stayNights > originalNights ? "Longer stay" : "Shorter stay";
            }

            suggestions.push({
              checkIn: checkInStr,
              checkOut: checkOutStr,
              price:
                availability.priceBreakdown?.totalPrice ||
                property.price_per_night * stayNights,
              available: availability.available,
              reason,
            });

            // Limit suggestions
            if (suggestions.length >= 10) {
              break;
            }
          } catch (error) {
            // Skip this suggestion if check fails
            continue;
          }
        }

        if (suggestions.length >= 10) {
          break;
        }
      }

      // Sort by availability first, then by price
      return suggestions.sort((a, b) => {
        if (a.available && !b.available) {
          return -1;
        }
        if (!a.available && b.available) {
          return 1;
        }
        return a.price - b.price;
      });
    } catch (error) {
      console.error("Error generating date suggestions:", error);
      return suggestions;
    }
  }

  /**
   * Get availability calendar for a property (30 days)
   */
  static async getAvailabilityCalendar(
    propertyId: string,
    startDate?: string
  ): Promise<{ date: string; available: boolean; price?: number }[]> {
    const start = startDate ? new Date(startDate) : new Date();
    const calendar = [];

    try {
      // Get 30 days of availability
      for (let i = 0; i < 30; i++) {
        const date = new Date(start);
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split("T")[0];

        // Check if this single date is available
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = nextDay.toISOString().split("T")[0];

        try {
          const availability = await this.checkAvailability({
            propertyId,
            checkIn: dateStr,
            checkOut: nextDayStr,
            guests: 1, // Minimum guests for availability check
          });

          calendar.push({
            date: dateStr,
            available: availability.available,
            price: availability.priceBreakdown?.pricePerNight,
          });
        } catch (error) {
          // If check fails, assume unavailable
          calendar.push({
            date: dateStr,
            available: false,
          });
        }
      }

      return calendar;
    } catch (error) {
      console.error("Error getting availability calendar:", error);
      return [];
    }
  }

  /**
   * Bulk availability check for multiple properties
   */
  static async checkMultipleProperties(
    propertyIds: string[],
    checkIn: string,
    checkOut: string,
    guests: number
  ): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    // Process in batches to avoid overwhelming the database
    const batchSize = 10;
    for (let i = 0; i < propertyIds.length; i += batchSize) {
      const batch = propertyIds.slice(i, i + batchSize);

      const batchPromises = batch.map(async (propertyId) => {
        try {
          const availability = await this.checkAvailability({
            propertyId,
            checkIn,
            checkOut,
            guests,
          });
          return { propertyId, available: availability.available };
        } catch (error) {
          return { propertyId, available: false };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach(({ propertyId, available }) => {
        results[propertyId] = available;
      });
    }

    return results;
  }

  /**
   * Get properties available for specific dates
   */
  static async getAvailableProperties(
    checkIn: string,
    checkOut: string,
    guests: number,
    filters?: {
      city?: string;
      minPrice?: number;
      maxPrice?: number;
      propertyTypes?: string[];
    }
  ): Promise<string[]> {
    try {
      // First get properties that match basic criteria
      let query = supabase
        .from("properties")
        .select("id")
        .eq("is_active", true)
        .gte("max_guests", guests);

      if (filters?.city) {
        query = query.eq("city", filters.city);
      }

      if (filters?.minPrice) {
        query = query.gte("price_per_night", filters.minPrice);
      }

      if (filters?.maxPrice) {
        query = query.lte("price_per_night", filters.maxPrice);
      }

      if (filters?.propertyTypes && filters.propertyTypes.length > 0) {
        query = query.in("property_type", filters.propertyTypes);
      }

      const { data: properties, error } = await query;

      if (error || !properties) {
        return [];
      }

      // Check availability for each property
      const propertyIds = properties.map((p) => p.id);
      const availabilityResults = await this.checkMultipleProperties(
        propertyIds,
        checkIn,
        checkOut,
        guests
      );

      return propertyIds.filter((id) => availabilityResults[id]);
    } catch (error) {
      console.error("Error getting available properties:", error);
      return [];
    }
  }
}
