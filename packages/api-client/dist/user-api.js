"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserAPI = void 0;
const base_api_client_1 = require("./base-api-client");
class UserAPI extends base_api_client_1.BaseAPIClient {
    /**
     * Get current user profile
     */
    async getCurrentUser() {
        const response = await this.get("/user/profile");
        return response.data;
    }
    /**
     * Update user profile
     */
    async updateProfile(params) {
        const response = await this.put("/user/profile", params);
        return response.data;
    }
    /**
     * Update user password
     */
    async updatePassword(params) {
        await this.put("/user/password", params);
    }
    /**
     * Upload user avatar
     */
    async uploadAvatar(image) {
        const formData = this.createAvatarFormData(image);
        const response = await this.post("/user/avatar", formData, { headers: { "Content-Type": "multipart/form-data" } });
        return response.data.avatar_url;
    }
    /**
     * Delete user account
     */
    async deleteAccount() {
        await this.delete("/user/account");
    }
    /**
     * Get user by ID (public profile)
     */
    async getUserById(id) {
        const response = await this.get(`/users/${id}`);
        return response.data;
    }
    /**
     * Get user's properties (if host)
     */
    async getUserProperties(userId) {
        const endpoint = userId
            ? `/users/${userId}/properties`
            : "/user/properties";
        const response = await this.get(endpoint);
        return response.data;
    }
    /**
     * Get user's bookings
     */
    async getUserBookings(status, page = 1, limit = 10) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        if (status) {
            queryParams.set("status", status);
        }
        const response = await this.get(`/user/bookings?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get user's reviews
     */
    async getUserReviews(type, page = 1, limit = 10) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        if (type) {
            queryParams.set("type", type);
        }
        const response = await this.get(`/user/reviews?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get user's favorites
     */
    async getUserFavorites(page = 1, limit = 20) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        const response = await this.get(`/user/favorites?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Update user preferences
     */
    async updatePreferences(preferences) {
        await this.put("/user/preferences", preferences);
    }
    /**
     * Get user preferences
     */
    async getPreferences() {
        const response = await this.get("/user/preferences");
        return response.data;
    }
}
exports.UserAPI = UserAPI;
