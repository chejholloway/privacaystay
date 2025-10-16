import type {
  Property,
  SearchFilters,
  SearchResponse,
  PaginatedResponse,
  APIResponse,
} from "@vacation-rental/shared-types";
import { BaseAPIClient } from "./base-api-client";
import type { RequestConfig } from "./types";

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

export abstract class PropertyAPI extends BaseAPIClient {
  /**
   * Search properties with filters
   */
  async searchProperties(
    params: PropertySearchParams
  ): Promise<SearchResponse> {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          queryParams.set(key, value.join(","));
        } else {
          queryParams.set(key, value.toString());
        }
      }
    });

    const response = await this.get<SearchResponse>(
      `/properties/search?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get property by ID
   */
  async getProperty(id: string): Promise<Property> {
    const response = await this.get<Property>(`/properties/${id}`);
    return response.data;
  }

  /**
   * Get multiple properties by IDs
   */
  async getProperties(ids: string[]): Promise<Property[]> {
    const queryParams = new URLSearchParams();
    queryParams.set("ids", ids.join(","));

    const response = await this.get<Property[]>(
      `/properties?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Check property availability
   */
  async checkAvailability(params: AvailabilityParams): Promise<{
    available: boolean;
    unavailableDates: string[];
    priceBreakdown?: any;
  }> {
    const response = await this.post<any>("/properties/availability", params);
    return response.data;
  }

  /**
   * Get property suggestions for search
   */
  async getSearchSuggestions(params: SuggestionsParams): Promise<string[]> {
    const queryParams = new URLSearchParams();
    queryParams.set("query", params.query);
    if (params.limit) {
      queryParams.set("limit", params.limit.toString());
    }

    const response = await this.get<string[]>(
      `/properties/suggestions?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get featured properties
   */
  async getFeaturedProperties(limit: number = 10): Promise<Property[]> {
    const response = await this.get<Property[]>(
      `/properties/featured?limit=${limit}`
    );
    return response.data;
  }

  /**
   * Get properties near location
   */
  async getPropertiesNearby(
    latitude: number,
    longitude: number,
    radius: number = 10,
    limit: number = 20
  ): Promise<Property[]> {
    const queryParams = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      radius: radius.toString(),
      limit: limit.toString(),
    });

    const response = await this.get<Property[]>(
      `/properties/nearby?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get property reviews
   */
  async getPropertyReviews(
    propertyId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<any>> {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await this.get<PaginatedResponse<any>>(
      `/properties/${propertyId}/reviews?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Create property (host only)
   */
  async createProperty(propertyData: Partial<Property>): Promise<Property> {
    const response = await this.post<Property>("/properties", propertyData);
    return response.data;
  }

  /**
   * Update property (host only)
   */
  async updateProperty(
    id: string,
    propertyData: Partial<Property>
  ): Promise<Property> {
    const response = await this.put<Property>(
      `/properties/${id}`,
      propertyData
    );
    return response.data;
  }

  /**
   * Delete property (host only)
   */
  async deleteProperty(id: string): Promise<void> {
    await this.delete(`/properties/${id}`);
  }

  /**
   * Upload property images
   */
  async uploadPropertyImages(
    propertyId: string,
    images: any[] | string[]
  ): Promise<string[]> {
    // This would be implemented differently for web vs mobile
    // Web: FormData with File objects
    // Mobile: Base64 strings or file URIs
    const formData = this.createImageFormData(images);

    const response = await this.post<string[]>(
      `/properties/${propertyId}/images`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return response.data;
  }

  /**
   * Platform-specific image form data creation (to be implemented by platform clients)
   */
  protected abstract createImageFormData(images: any[] | string[]): any;
}
