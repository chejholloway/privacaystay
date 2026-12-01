/**
 * Booking API Service for TanStack Query integration
 * Handles booking creation, management, and status updates with proper error handling
 */

import {
  BaseAPIService,
  APIError,
  PaginatedResponse,
  APIResponse,
} from "./base-api-service";
import { supabase } from "@/lib/supabase";
import type { PostgrestFilterBuilder } from "@supabase/supabase-js";
import { Booking, BookingFilters } from "@/types";

type BookingQueryBuilder = PostgrestFilterBuilder<any, any, any, any>;

// Booking creation parameters
export interface CreateBookingParams {
  property_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  special_requests?: string;
}

// Booking update parameters
export interface UpdateBookingParams {
  status?: "pending" | "confirmed" | "cancelled" | "completed";
  payment_status?: "unpaid" | "paid" | "refunded";
  payment_intent_id?: string;
  special_requests?: string;
}

// Booking list parameters
export interface BookingListParams {
  filters?: BookingFilters;
  page?: number;
  limit?: number;
  sortBy?: "created_at" | "check_in" | "check_out" | "total_price";
  sortOrder?: "asc" | "desc";
}

/**
 * Booking API Service class
 * Extends BaseAPIService with booking-specific functionality
 */
export class BookingAPIService extends BaseAPIService {
  /**
   * Create a new booking
   */
  static async createBooking(
    params: CreateBookingParams
  ): Promise<APIResponse<Booking>> {
    // Validate booking parameters
    this.validateBookingParams(params);

    try {
      // Ensure user is authenticated
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Check property availability first
      await this.validateAvailability(
        params.property_id,
        params.check_in,
        params.check_out
      );

      // Create booking
      const { data, error } = await supabase
        .from("bookings")
        .insert({
          property_id: params.property_id,
          guest_id: session.user.id,
          check_in: params.check_in,
          check_out: params.check_out,
          guests: params.guests,
          total_price: params.total_price,
          status: "pending",
          payment_status: "unpaid",
          special_requests: params.special_requests,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select(
          `
          *,
          property:properties(*),
          guest:users!bookings_guest_id_fkey(id, full_name, email, avatar_url)
        `
        )
        .single();

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data,
        status: 201,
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
   * Get booking by ID
   */
  static async getBooking(bookingId: string): Promise<APIResponse<Booking>> {
    if (!bookingId) {
      throw new APIError("Booking ID is required", 400, "MISSING_BOOKING_ID");
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      const { data, error } = await supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties(*),
          guest:users!bookings_guest_id_fkey(id, full_name, email, avatar_url)
        `
        )
        .eq("id", bookingId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          throw new APIError("Booking not found", 404, "BOOKING_NOT_FOUND");
        }
        throw APIError.fromSupabaseError(error);
      }

      // Check if user has access to this booking
      const isGuest = data.guest_id === session.user.id;
      const isHost = data.property?.host_id === session.user.id;

      if (!isGuest && !isHost) {
        throw new APIError(
          "Unauthorized to access this booking",
          403,
          "UNAUTHORIZED"
        );
      }

      return {
        data,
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
   * Update booking
   */
  static async updateBooking(
    bookingId: string,
    updates: UpdateBookingParams
  ): Promise<APIResponse<Booking>> {
    if (!bookingId) {
      throw new APIError("Booking ID is required", 400, "MISSING_BOOKING_ID");
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Get existing booking to check permissions
      const existingBooking = await this.getBooking(bookingId);

      // Validate status transitions
      if (updates.status) {
        this.validateStatusTransition(
          existingBooking.data.status,
          updates.status
        );
      }

      const { data, error } = await supabase
        .from("bookings")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", bookingId)
        .select(
          `
          *,
          property:properties(*),
          guest:users!bookings_guest_id_fkey(id, full_name, email, avatar_url)
        `
        )
        .single();

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data,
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
   * Cancel booking
   */
  static async cancelBooking(
    bookingId: string,
    reason?: string
  ): Promise<APIResponse<Booking>> {
    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Get existing booking
      const existingBooking = await this.getBooking(bookingId);

      // Check if cancellation is allowed
      if (existingBooking.data.status === "cancelled") {
        throw new APIError(
          "Booking is already cancelled",
          400,
          "ALREADY_CANCELLED"
        );
      }

      if (existingBooking.data.status === "completed") {
        throw new APIError(
          "Cannot cancel completed booking",
          400,
          "CANNOT_CANCEL_COMPLETED"
        );
      }

      // Check cancellation policy (simplified - 24 hours before check-in)
      const checkInDate = new Date(existingBooking.data.check_in);
      const now = new Date();
      const hoursUntilCheckIn =
        (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (hoursUntilCheckIn < 24) {
        throw new APIError(
          "Cannot cancel within 24 hours of check-in",
          400,
          "CANCELLATION_POLICY_VIOLATION"
        );
      }

      return this.updateBooking(bookingId, {
        status: "cancelled",
        special_requests: reason ? `Cancellation reason: ${reason}` : undefined,
      });
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Get user bookings with pagination and filtering
   */
  static async getUserBookings(
    userId: string,
    params: BookingListParams = {}
  ): Promise<PaginatedResponse<Booking>> {
    const {
      filters = {},
      page = 1,
      limit = 20,
      sortBy = "created_at",
      sortOrder = "desc",
    } = params;

    // Validate pagination
    this.validatePagination(page, limit);

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only access their own bookings (unless admin)
      if (session.user.id !== userId) {
        // Check if user is admin (simplified check)
        const { data: user } = await supabase
          .from("users")
          .select("is_admin")
          .eq("id", session.user.id)
          .single();

        if (!user?.is_admin) {
          throw new APIError(
            "Unauthorized to access these bookings",
            403,
            "UNAUTHORIZED"
          );
        }
      }

      let query = supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties(*),
          guest:users!bookings_guest_id_fkey(id, full_name, email, avatar_url)
        `,
          { count: "exact" }
        )
        .eq("guest_id", userId);

      // Apply filters
      query = this.applyBookingFilters(query, filters);

      // Apply sorting
      query = query.order(sortBy, { ascending: sortOrder === "asc" });

      // Apply pagination
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return this.transformPaginatedResponse(
        data || [],
        count || 0,
        page,
        limit
      );
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Get host bookings (bookings for properties owned by the host)
   */
  static async getHostBookings(
    hostId: string,
    params: BookingListParams = {}
  ): Promise<PaginatedResponse<Booking>> {
    const {
      filters = {},
      page = 1,
      limit = 20,
      sortBy = "created_at",
      sortOrder = "desc",
    } = params;

    // Validate pagination
    this.validatePagination(page, limit);

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only access their own host bookings
      if (session.user.id !== hostId) {
        throw new APIError(
          "Unauthorized to access these bookings",
          403,
          "UNAUTHORIZED"
        );
      }

      let query = supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties!inner(*),
          guest:users!bookings_guest_id_fkey(id, full_name, email, avatar_url)
        `,
          { count: "exact" }
        )
        .eq("property.host_id", hostId);

      // Apply filters
      query = this.applyBookingFilters(query, filters);

      // Apply sorting
      query = query.order(sortBy, { ascending: sortOrder === "asc" });

      // Apply pagination
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return this.transformPaginatedResponse(
        data || [],
        count || 0,
        page,
        limit
      );
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  // Private helper methods

  /**
   * Validate booking parameters
   */
  private static validateBookingParams(params: CreateBookingParams): void {
    const { property_id, check_in, check_out, guests, total_price } = params;

    if (!property_id) {
      throw new APIError("Property ID is required", 400, "MISSING_PROPERTY_ID");
    }

    if (!check_in || !check_out) {
      throw new APIError(
        "Check-in and check-out dates are required",
        400,
        "MISSING_DATES"
      );
    }

    // Validate dates
    const checkInDate = new Date(check_in);
    const checkOutDate = new Date(check_out);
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

    if (guests < 1 || guests > 20) {
      throw new APIError(
        "Guest count must be between 1 and 20",
        400,
        "INVALID_GUEST_COUNT"
      );
    }

    if (total_price <= 0) {
      throw new APIError(
        "Total price must be greater than 0",
        400,
        "INVALID_PRICE"
      );
    }
  }

  /**
   * Validate property availability
   */
  private static async validateAvailability(
    propertyId: string,
    checkIn: string,
    checkOut: string
  ): Promise<void> {
    const { data: conflictingBookings, error } = await supabase
      .from("bookings")
      .select("id")
      .eq("property_id", propertyId)
      .in("status", ["confirmed", "pending"])
      .or(`and(check_in.lte.${checkOut},check_out.gt.${checkIn})`);

    if (error) {
      throw APIError.fromSupabaseError(error);
    }

    if (conflictingBookings && conflictingBookings.length > 0) {
      throw new APIError(
        "Property is not available for the selected dates",
        409,
        "PROPERTY_UNAVAILABLE"
      );
    }
  }

  /**
   * Validate status transitions
   */
  private static validateStatusTransition(
    currentStatus: string,
    newStatus: string
  ): void {
    const validTransitions: Record<string, string[]> = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["completed", "cancelled"],
      cancelled: [], // Cannot transition from cancelled
      completed: [], // Cannot transition from completed
    };

    const allowedTransitions = validTransitions[currentStatus] || [];

    if (!allowedTransitions.includes(newStatus)) {
      throw new APIError(
        `Cannot transition from ${currentStatus} to ${newStatus}`,
        400,
        "INVALID_STATUS_TRANSITION"
      );
    }
  }

  /**
   * Apply booking filters to query
   */
  private static applyBookingFilters<T extends BookingQueryBuilder>(
    query: T,
    filters: BookingFilters
  ): T {
    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.propertyId) {
      query = query.eq("property_id", filters.propertyId);
    }

    if (filters.dateRange) {
      const { startDate, endDate } = filters.dateRange;
      query = query
        .gte("check_in", startDate.toISOString())
        .lte("check_out", endDate.toISOString());
    }

    return query;
  }
}
