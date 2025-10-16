import type { Booking, PaginatedResponse } from '@vacation-rental/shared-types';
import { BaseAPIClient } from './base-api-client';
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
    status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
    property_id?: string;
    guest_id?: string;
    host_id?: string;
    page?: number;
    limit?: number;
    start_date?: string;
    end_date?: string;
}
export declare abstract class BookingAPI extends BaseAPIClient {
    /**
     * Create a new booking
     */
    createBooking(params: CreateBookingParams): Promise<Booking>;
    /**
     * Get booking by ID
     */
    getBooking(id: string): Promise<Booking>;
    /**
     * Update booking
     */
    updateBooking(id: string, params: UpdateBookingParams): Promise<Booking>;
    /**
     * Cancel booking
     */
    cancelBooking(id: string, reason?: string): Promise<Booking>;
    /**
     * Confirm booking (host action)
     */
    confirmBooking(id: string): Promise<Booking>;
    /**
     * Complete booking (check-out)
     */
    completeBooking(id: string): Promise<Booking>;
    /**
     * Get bookings list with filters
     */
    getBookings(params?: BookingListParams): Promise<PaginatedResponse<Booking>>;
    /**
     * Get booking requests for host
     */
    getBookingRequests(status?: 'pending' | 'all', page?: number, limit?: number): Promise<PaginatedResponse<Booking>>;
    /**
     * Get upcoming bookings
     */
    getUpcomingBookings(limit?: number): Promise<Booking[]>;
    /**
     * Get booking history
     */
    getBookingHistory(page?: number, limit?: number): Promise<PaginatedResponse<Booking>>;
    /**
     * Process payment for booking
     */
    processPayment(bookingId: string, paymentData: any): Promise<{
        success: boolean;
        payment_intent_id?: string;
        error?: string;
    }>;
    /**
     * Get booking payment status
     */
    getPaymentStatus(bookingId: string): Promise<{
        status: 'unpaid' | 'paid' | 'refunded';
        payment_intent_id?: string;
        amount?: number;
    }>;
    /**
     * Request refund for booking
     */
    requestRefund(bookingId: string, reason: string): Promise<{
        success: boolean;
        refund_id?: string;
        amount?: number;
    }>;
    /**
     * Check-in to booking
     */
    checkIn(bookingId: string, checkInData?: any): Promise<{
        success: boolean;
        check_in_time: string;
        access_code?: string;
    }>;
    /**
     * Get booking messages/communication
     */
    getBookingMessages(bookingId: string, page?: number, limit?: number): Promise<PaginatedResponse<any>>;
    /**
     * Send message related to booking
     */
    sendBookingMessage(bookingId: string, message: string): Promise<any>;
}
