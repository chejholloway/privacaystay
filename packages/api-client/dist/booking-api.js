"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingAPI = void 0;
const base_api_client_1 = require("./base-api-client");
class BookingAPI extends base_api_client_1.BaseAPIClient {
    /**
     * Create a new booking
     */
    async createBooking(params) {
        const response = await this.post("/bookings", params);
        return response.data;
    }
    /**
     * Get booking by ID
     */
    async getBooking(id) {
        const response = await this.get(`/bookings/${id}`);
        return response.data;
    }
    /**
     * Update booking
     */
    async updateBooking(id, params) {
        const response = await this.put(`/bookings/${id}`, params);
        return response.data;
    }
    /**
     * Cancel booking
     */
    async cancelBooking(id, reason) {
        const response = await this.patch(`/bookings/${id}/cancel`, {
            reason,
        });
        return response.data;
    }
    /**
     * Confirm booking (host action)
     */
    async confirmBooking(id) {
        const response = await this.patch(`/bookings/${id}/confirm`);
        return response.data;
    }
    /**
     * Complete booking (check-out)
     */
    async completeBooking(id) {
        const response = await this.patch(`/bookings/${id}/complete`);
        return response.data;
    }
    /**
     * Get bookings list with filters
     */
    async getBookings(params = {}) {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                queryParams.set(key, value.toString());
            }
        });
        const response = await this.get(`/bookings?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get booking requests for host
     */
    async getBookingRequests(status = "pending", page = 1, limit = 10) {
        const queryParams = new URLSearchParams({
            status,
            page: page.toString(),
            limit: limit.toString(),
        });
        const response = await this.get(`/bookings/requests?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get upcoming bookings
     */
    async getUpcomingBookings(limit = 5) {
        const response = await this.get(`/bookings/upcoming?limit=${limit}`);
        return response.data;
    }
    /**
     * Get booking history
     */
    async getBookingHistory(page = 1, limit = 10) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        const response = await this.get(`/bookings/history?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Process payment for booking
     */
    async processPayment(bookingId, paymentData) {
        const response = await this.post(`/bookings/${bookingId}/payment`, paymentData);
        return response.data;
    }
    /**
     * Get booking payment status
     */
    async getPaymentStatus(bookingId) {
        const response = await this.get(`/bookings/${bookingId}/payment`);
        return response.data;
    }
    /**
     * Request refund for booking
     */
    async requestRefund(bookingId, reason) {
        const response = await this.post(`/bookings/${bookingId}/refund`, {
            reason,
        });
        return response.data;
    }
    /**
     * Check-in to booking
     */
    async checkIn(bookingId, checkInData) {
        const response = await this.post(`/bookings/${bookingId}/checkin`, checkInData);
        return response.data;
    }
    /**
     * Get booking messages/communication
     */
    async getBookingMessages(bookingId, page = 1, limit = 20) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        const response = await this.get(`/bookings/${bookingId}/messages?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Send message related to booking
     */
    async sendBookingMessage(bookingId, message) {
        const response = await this.post(`/bookings/${bookingId}/messages`, {
            message,
        });
        return response.data;
    }
}
exports.BookingAPI = BookingAPI;
