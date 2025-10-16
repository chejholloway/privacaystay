"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PropertyAPI = void 0;
const base_api_client_1 = require("./base-api-client");
class PropertyAPI extends base_api_client_1.BaseAPIClient {
    /**
     * Search properties with filters
     */
    async searchProperties(params) {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                if (Array.isArray(value)) {
                    queryParams.set(key, value.join(","));
                }
                else {
                    queryParams.set(key, value.toString());
                }
            }
        });
        const response = await this.get(`/properties/search?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get property by ID
     */
    async getProperty(id) {
        const response = await this.get(`/properties/${id}`);
        return response.data;
    }
    /**
     * Get multiple properties by IDs
     */
    async getProperties(ids) {
        const queryParams = new URLSearchParams();
        queryParams.set("ids", ids.join(","));
        const response = await this.get(`/properties?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Check property availability
     */
    async checkAvailability(params) {
        const response = await this.post("/properties/availability", params);
        return response.data;
    }
    /**
     * Get property suggestions for search
     */
    async getSearchSuggestions(params) {
        const queryParams = new URLSearchParams();
        queryParams.set("query", params.query);
        if (params.limit) {
            queryParams.set("limit", params.limit.toString());
        }
        const response = await this.get(`/properties/suggestions?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get featured properties
     */
    async getFeaturedProperties(limit = 10) {
        const response = await this.get(`/properties/featured?limit=${limit}`);
        return response.data;
    }
    /**
     * Get properties near location
     */
    async getPropertiesNearby(latitude, longitude, radius = 10, limit = 20) {
        const queryParams = new URLSearchParams({
            latitude: latitude.toString(),
            longitude: longitude.toString(),
            radius: radius.toString(),
            limit: limit.toString(),
        });
        const response = await this.get(`/properties/nearby?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Get property reviews
     */
    async getPropertyReviews(propertyId, page = 1, limit = 10) {
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        const response = await this.get(`/properties/${propertyId}/reviews?${queryParams.toString()}`);
        return response.data;
    }
    /**
     * Create property (host only)
     */
    async createProperty(propertyData) {
        const response = await this.post("/properties", propertyData);
        return response.data;
    }
    /**
     * Update property (host only)
     */
    async updateProperty(id, propertyData) {
        const response = await this.put(`/properties/${id}`, propertyData);
        return response.data;
    }
    /**
     * Delete property (host only)
     */
    async deleteProperty(id) {
        await this.delete(`/properties/${id}`);
    }
    /**
     * Upload property images
     */
    async uploadPropertyImages(propertyId, images) {
        // This would be implemented differently for web vs mobile
        // Web: FormData with File objects
        // Mobile: Base64 strings or file URIs
        const formData = this.createImageFormData(images);
        const response = await this.post(`/properties/${propertyId}/images`, formData, { headers: { "Content-Type": "multipart/form-data" } });
        return response.data;
    }
}
exports.PropertyAPI = PropertyAPI;
