import type { Property, SearchFilters, SearchResponse, PaginatedResponse } from "@vacation-rental/shared-types";
import { BaseAPIClient } from "./base-api-client";
export interface PropertySearchParams extends Partial<SearchFilters> {
    page?: number;
    limit?: number;
}
export interface AvailabilityParams {
    propertyId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
}
export interface SuggestionsParams {
    query: string;
    limit?: number;
}
export declare abstract class PropertyAPI extends BaseAPIClient {
    /**
     * Search properties with filters
     */
    searchProperties(params: PropertySearchParams): Promise<SearchResponse>;
    /**
     * Get property by ID
     */
    getProperty(id: string): Promise<Property>;
    /**
     * Get multiple properties by IDs
     */
    getProperties(ids: string[]): Promise<Property[]>;
    /**
     * Check property availability
     */
    checkAvailability(params: AvailabilityParams): Promise<{
        available: boolean;
        unavailableDates: string[];
        priceBreakdown?: any;
    }>;
    /**
     * Get property suggestions for search
     */
    getSearchSuggestions(params: SuggestionsParams): Promise<string[]>;
    /**
     * Get featured properties
     */
    getFeaturedProperties(limit?: number): Promise<Property[]>;
    /**
     * Get properties near location
     */
    getPropertiesNearby(latitude: number, longitude: number, radius?: number, limit?: number): Promise<Property[]>;
    /**
     * Get property reviews
     */
    getPropertyReviews(propertyId: string, page?: number, limit?: number): Promise<PaginatedResponse<any>>;
    /**
     * Create property (host only)
     */
    createProperty(propertyData: Partial<Property>): Promise<Property>;
    /**
     * Update property (host only)
     */
    updateProperty(id: string, propertyData: Partial<Property>): Promise<Property>;
    /**
     * Delete property (host only)
     */
    deleteProperty(id: string): Promise<void>;
    /**
     * Upload property images
     */
    uploadPropertyImages(propertyId: string, images: any[] | string[]): Promise<string[]>;
    /**
     * Platform-specific image form data creation (to be implemented by platform clients)
     */
    protected abstract createImageFormData(images: any[] | string[]): any;
}
