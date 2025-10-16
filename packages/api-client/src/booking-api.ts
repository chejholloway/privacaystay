import type {
  Booking,
  APIResponse,
  PaginatedResponse,
} from "@vacation-rental/shared-types";
import { BaseAPIClient } from "./base-api-client";

export interface CreateBookingParams {
  property_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  special_requests?: string;
}

export interface UpdateBookingParams {
  check_in?: string;
  check_out?: string;
  guests?: number;
  special_requests?: string;
}

export interface BookingListParams {
  status?: "pending" | "confirmed" | "cancelled" | "completed";
  property_id?: string;
  guest_id?: string;
  host_id?: string;
  page?: number;
  limit?: number;
  start_date?: string;
  end_date?: string;
}

export abstract class BookingAPI extends BaseAPIClient {
  /**
   * Create a new booking
   */
  async createBooking(params: CreateBookingParams): Promise<Booking> {
    const response = await this.post<Booking>("/bookings", params);
    return response.data;
  }

  /**
   * Get booking by ID
   */
  async getBooking(id: string): Promise<Booking> {
    const response = await this.get<Booking>(`/bookings/${id}`);
    return response.data;
  }

  /**
   * Update booking
   */
  async updateBooking(
    id: string,
    params: UpdateBookingParams
  ): Promise<Booking> {
    const response = await this.put<Booking>(`/bookings/${id}`, params);
    return response.data;
  }

  /**
   * Cancel booking
   */
  async cancelBooking(id: string, reason?: string): Promise<Booking> {
    const response = await this.patch<Booking>(`/bookings/${id}/cancel`, {
      reason,
    });
    return response.data;
  }

  /**
   * Confirm booking (host action)
   */
  async confirmBooking(id: string): Promise<Booking> {
    const response = await this.patch<Booking>(`/bookings/${id}/confirm`);
    return response.data;
  }

  /**
   * Complete booking (check-out)
   */
  async completeBooking(id: string): Promise<Booking> {
    const response = await this.patch<Booking>(`/bookings/${id}/complete`);
    return response.data;
  }

  /**
   * Get bookings list with filters
   */
  async getBookings(
    params: BookingListParams = {}
  ): Promise<PaginatedResponse<Booking>> {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.set(key, value.toString());
      }
    });

    const response = await this.get<PaginatedResponse<Booking>>(
      `/bookings?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get booking requests for host
   */
  async getBookingRequests(
    status: "pending" | "all" = "pending",
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<Booking>> {
    const queryParams = new URLSearchParams({
      status,
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await this.get<PaginatedResponse<Booking>>(
      `/bookings/requests?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get upcoming bookings
   */
  async getUpcomingBookings(limit: number = 5): Promise<Booking[]> {
    const response = await this.get<Booking[]>(
      `/bookings/upcoming?limit=${limit}`
    );
    return response.data;
  }

  /**
   * Get booking history
   */
  async getBookingHistory(
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<Booking>> {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await this.get<PaginatedResponse<Booking>>(
      `/bookings/history?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Process payment for booking
   */
  async processPayment(
    bookingId: string,
    paymentData: any
  ): Promise<{
    success: boolean;
    payment_intent_id?: string;
    error?: string;
  }> {
    const response = await this.post<any>(
      `/bookings/${bookingId}/payment`,
      paymentData
    );
    return response.data;
  }

  /**
   * Get booking payment status
   */
  async getPaymentStatus(bookingId: string): Promise<{
    status: "unpaid" | "paid" | "refunded";
    payment_intent_id?: string;
    amount?: number;
  }> {
    const response = await this.get<any>(`/bookings/${bookingId}/payment`);
    return response.data;
  }

  /**
   * Request refund for booking
   */
  async requestRefund(
    bookingId: string,
    reason: string
  ): Promise<{
    success: boolean;
    refund_id?: string;
    amount?: number;
  }> {
    const response = await this.post<any>(`/bookings/${bookingId}/refund`, {
      reason,
    });
    return response.data;
  }

  /**
   * Check-in to booking
   */
  async checkIn(
    bookingId: string,
    checkInData?: any
  ): Promise<{
    success: boolean;
    check_in_time: string;
    access_code?: string;
  }> {
    const response = await this.post<any>(
      `/bookings/${bookingId}/checkin`,
      checkInData
    );
    return response.data;
  }

  /**
   * Get booking messages/communication
   */
  async getBookingMessages(
    bookingId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResponse<any>> {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await this.get<PaginatedResponse<any>>(
      `/bookings/${bookingId}/messages?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Send message related to booking
   */
  async sendBookingMessage(bookingId: string, message: string): Promise<any> {
    const response = await this.post<any>(`/bookings/${bookingId}/messages`, {
      message,
    });
    return response.data;
  }
}
