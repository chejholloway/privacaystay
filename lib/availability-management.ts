// Availability management service for hosts

import { supabase } from "@/lib/supabase";
import { format, eachDayOfInterval, startOfDay, endOfDay } from "date-fns";

export interface AvailabilityRecord {
  id?: string;
  property_id: string;
  date: string;
  is_available: boolean;
  price_override?: number | null;
  minimum_stay: number;
  created_at?: string;
}

export interface BulkAvailabilityUpdate {
  property_id: string;
  start_date: Date;
  end_date: Date;
  is_available: boolean;
  price_override?: number | null;
  minimum_stay?: number;
}

export interface AvailabilityStats {
  total_days: number;
  available_days: number;
  blocked_days: number;
  booked_days: number;
  custom_price_days: number;
  occupancy_rate: number;
}

export class AvailabilityManagementService {
  /**
   * Get availability records for a property within a date range
   */
  static async getAvailability(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<AvailabilityRecord[]> {
    try {
      const { data, error } = await supabase
        .from("property_availability")
        .select("*")
        .eq("property_id", propertyId)
        .gte("date", format(startDate, "yyyy-MM-dd"))
        .lte("date", format(endDate, "yyyy-MM-dd"))
        .order("date", { ascending: true });

      if (error) {
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error("Error fetching availability:", error);
      throw error;
    }
  }

  /**
   * Update availability for a single date
   */
  static async updateSingleDate(
    propertyId: string,
    date: Date,
    isAvailable: boolean,
    priceOverride?: number | null,
    minimumStay: number = 1
  ): Promise<void> {
    try {
      const dateStr = format(date, "yyyy-MM-dd");

      const updateData: Partial<AvailabilityRecord> = {
        property_id: propertyId,
        date: dateStr,
        is_available: isAvailable,
        price_override: priceOverride,
        minimum_stay: minimumStay,
      };

      const { error } = await supabase
        .from("property_availability")
        .upsert(updateData, {
          onConflict: "property_id,date",
          ignoreDuplicates: false,
        });

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error("Error updating single date availability:", error);
      throw error;
    }
  }

  /**
   * Bulk update availability for a date range
   */
  static async bulkUpdateAvailability({
    property_id,
    start_date,
    end_date,
    is_available,
    price_override,
    minimum_stay = 1,
  }: BulkAvailabilityUpdate): Promise<void> {
    try {
      const dates = eachDayOfInterval({ start: start_date, end: end_date });

      const updates = dates.map((date) => ({
        property_id,
        date: format(date, "yyyy-MM-dd"),
        is_available,
        price_override,
        minimum_stay,
      }));

      // Process in batches to avoid overwhelming the database
      const batchSize = 50;
      for (let i = 0; i < updates.length; i += batchSize) {
        const batch = updates.slice(i, i + batchSize);

        const { error } = await supabase
          .from("property_availability")
          .upsert(batch, {
            onConflict: "property_id,date",
            ignoreDuplicates: false,
          });

        if (error) {
          throw error;
        }
      }
    } catch (error) {
      console.error("Error bulk updating availability:", error);
      throw error;
    }
  }

  /**
   * Block dates (set as unavailable)
   */
  static async blockDates(
    propertyId: string,
    startDate: Date,
    endDate: Date,
    reason?: string
  ): Promise<void> {
    return this.bulkUpdateAvailability({
      property_id: propertyId,
      start_date: startDate,
      end_date: endDate,
      is_available: false,
    });
  }

  /**
   * Unblock dates (set as available)
   */
  static async unblockDates(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<void> {
    return this.bulkUpdateAvailability({
      property_id: propertyId,
      start_date: startDate,
      end_date: endDate,
      is_available: true,
    });
  }

  /**
   * Set custom pricing for a date range
   */
  static async setCustomPricing(
    propertyId: string,
    startDate: Date,
    endDate: Date,
    pricePerNight: number,
    minimumStay: number = 1
  ): Promise<void> {
    return this.bulkUpdateAvailability({
      property_id: propertyId,
      start_date: startDate,
      end_date: endDate,
      is_available: true,
      price_override: pricePerNight,
      minimum_stay: minimumStay,
    });
  }

  /**
   * Clear custom pricing for a date range (revert to default)
   */
  static async clearCustomPricing(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<void> {
    return this.bulkUpdateAvailability({
      property_id: propertyId,
      start_date: startDate,
      end_date: endDate,
      is_available: true,
      price_override: null,
    });
  }

  /**
   * Get availability statistics for a property
   */
  static async getAvailabilityStats(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<AvailabilityStats> {
    try {
      // Get all dates in range
      const allDates = eachDayOfInterval({ start: startDate, end: endDate });
      const totalDays = allDates.length;

      // Get availability records
      const availability = await this.getAvailability(
        propertyId,
        startDate,
        endDate
      );

      // Get bookings for the period
      const { data: bookings, error: bookingError } = await supabase
        .from("bookings")
        .select("check_in, check_out, status")
        .eq("property_id", propertyId)
        .in("status", ["confirmed", "pending"])
        .gte("check_out", format(startDate, "yyyy-MM-dd"))
        .lte("check_in", format(endDate, "yyyy-MM-dd"));

      if (bookingError) {
        throw bookingError;
      }

      // Calculate stats
      let availableDays = 0;
      let blockedDays = 0;
      let bookedDays = 0;
      let customPriceDays = 0;

      allDates.forEach((date) => {
        const dateStr = format(date, "yyyy-MM-dd");
        const availabilityRecord = availability.find((a) => a.date === dateStr);

        // Check if date is booked
        const isBooked = bookings?.some((booking) => {
          const checkIn = new Date(booking.check_in);
          const checkOut = new Date(booking.check_out);
          return date >= checkIn && date < checkOut;
        });

        if (isBooked) {
          bookedDays++;
        } else if (availabilityRecord?.is_available === false) {
          blockedDays++;
        } else {
          availableDays++;
        }

        if (availabilityRecord?.price_override) {
          customPriceDays++;
        }
      });

      const occupancyRate = totalDays > 0 ? (bookedDays / totalDays) * 100 : 0;

      return {
        total_days: totalDays,
        available_days: availableDays,
        blocked_days: blockedDays,
        booked_days: bookedDays,
        custom_price_days: customPriceDays,
        occupancy_rate: Math.round(occupancyRate * 100) / 100,
      };
    } catch (error) {
      console.error("Error calculating availability stats:", error);
      throw error;
    }
  }

  /**
   * Get upcoming bookings for a property
   */
  static async getUpcomingBookings(
    propertyId: string,
    limit: number = 10
  ): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          `
          *,
          guest:profiles!bookings_guest_id_fkey(id, full_name, email)
        `
        )
        .eq("property_id", propertyId)
        .in("status", ["confirmed", "pending"])
        .gte("check_in", format(new Date(), "yyyy-MM-dd"))
        .order("check_in", { ascending: true })
        .limit(limit);

      if (error) {
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error("Error fetching upcoming bookings:", error);
      throw error;
    }
  }

  /**
   * Check for booking conflicts when updating availability
   */
  static async checkBookingConflicts(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<any[]> {
    try {
      const { data: conflicts, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("property_id", propertyId)
        .in("status", ["confirmed", "pending"])
        .not("check_out", "lte", format(startDate, "yyyy-MM-dd"))
        .not("check_in", "gte", format(endDate, "yyyy-MM-dd"));

      if (error) {
        throw error;
      }
      return conflicts || [];
    } catch (error) {
      console.error("Error checking booking conflicts:", error);
      throw error;
    }
  }

  /**
   * Sync availability with external calendar (iCal)
   */
  static async syncExternalCalendar(
    propertyId: string,
    icalUrl: string
  ): Promise<void> {
    // This would integrate with external calendar services
    // For now, we'll just throw a not implemented error
    throw new Error("External calendar sync not implemented yet");
  }

  /**
   * Generate availability report for a property
   */
  static async generateAvailabilityReport(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    stats: AvailabilityStats;
    availability: AvailabilityRecord[];
    bookings: any[];
    recommendations: string[];
  }> {
    try {
      const [stats, availability, bookings] = await Promise.all([
        this.getAvailabilityStats(propertyId, startDate, endDate),
        this.getAvailability(propertyId, startDate, endDate),
        this.getUpcomingBookings(propertyId),
      ]);

      // Generate recommendations based on data
      const recommendations: string[] = [];

      if (stats.occupancy_rate < 30) {
        recommendations.push(
          "Consider lowering prices or improving listing visibility"
        );
      }

      if (stats.blocked_days > stats.available_days) {
        recommendations.push(
          "You have many blocked dates - consider opening more availability"
        );
      }

      if (stats.custom_price_days === 0) {
        recommendations.push(
          "Consider setting higher prices for peak dates and holidays"
        );
      }

      return {
        stats,
        availability,
        bookings,
        recommendations,
      };
    } catch (error) {
      console.error("Error generating availability report:", error);
      throw error;
    }
  }

  /**
   * Auto-block past dates
   */
  static async autoBlockPastDates(propertyId: string): Promise<void> {
    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      // Block all dates before today
      const { error } = await supabase.from("property_availability").upsert(
        {
          property_id: propertyId,
          date: format(yesterday, "yyyy-MM-dd"),
          is_available: false,
          minimum_stay: 1,
        },
        {
          onConflict: "property_id,date",
          ignoreDuplicates: false,
        }
      );

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error("Error auto-blocking past dates:", error);
      throw error;
    }
  }

  /**
   * Set seasonal pricing rules
   */
  static async setSeasonalPricing(
    propertyId: string,
    rules: {
      startDate: Date;
      endDate: Date;
      priceMultiplier: number;
      minimumStay?: number;
    }[]
  ): Promise<void> {
    try {
      // Get property base price
      const { data: property, error: propertyError } = await supabase
        .from("properties")
        .select("price_per_night, base_price")
        .eq("id", propertyId)
        .single();

      if (propertyError) {
        throw propertyError;
      }

      const basePrice = property.base_price || property.price_per_night;

      // Apply each rule
      for (const rule of rules) {
        const customPrice = Math.round(basePrice * rule.priceMultiplier);

        await this.setCustomPricing(
          propertyId,
          rule.startDate,
          rule.endDate,
          customPrice,
          rule.minimumStay
        );
      }
    } catch (error) {
      console.error("Error setting seasonal pricing:", error);
      throw error;
    }
  }
}
