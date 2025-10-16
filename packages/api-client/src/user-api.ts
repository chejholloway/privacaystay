import type { User, APIResponse } from "@vacation-rental/shared-types";
import { BaseAPIClient } from "./base-api-client";

export interface UserProfileUpdateParams {
  full_name?: string;
  bio?: string;
  phone?: string;
  avatar_url?: string;
}

export interface PasswordUpdateParams {
  currentPassword: string;
  newPassword: string;
}

export abstract class UserAPI extends BaseAPIClient {
  /**
   * Get current user profile
   */
  async getCurrentUser(): Promise<User> {
    const response = await this.get<User>("/user/profile");
    return response.data;
  }

  /**
   * Update user profile
   */
  async updateProfile(params: UserProfileUpdateParams): Promise<User> {
    const response = await this.put<User>("/user/profile", params);
    return response.data;
  }

  /**
   * Update user password
   */
  async updatePassword(params: PasswordUpdateParams): Promise<void> {
    await this.put("/user/password", params);
  }

  /**
   * Upload user avatar
   */
  async uploadAvatar(image: any | string): Promise<string> {
    const formData = this.createAvatarFormData(image);

    const response = await this.post<{ avatar_url: string }>(
      "/user/avatar",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return response.data.avatar_url;
  }

  /**
   * Delete user account
   */
  async deleteAccount(): Promise<void> {
    await this.delete("/user/account");
  }

  /**
   * Get user by ID (public profile)
   */
  async getUserById(id: string): Promise<Partial<User>> {
    const response = await this.get<Partial<User>>(`/users/${id}`);
    return response.data;
  }

  /**
   * Get user's properties (if host)
   */
  async getUserProperties(userId?: string): Promise<any[]> {
    const endpoint = userId
      ? `/users/${userId}/properties`
      : "/user/properties";
    const response = await this.get<any[]>(endpoint);
    return response.data;
  }

  /**
   * Get user's bookings
   */
  async getUserBookings(
    status?: string,
    page: number = 1,
    limit: number = 10
  ): Promise<any> {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    if (status) {
      queryParams.set("status", status);
    }

    const response = await this.get<any>(
      `/user/bookings?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get user's reviews
   */
  async getUserReviews(
    type?: "received" | "given",
    page: number = 1,
    limit: number = 10
  ): Promise<any> {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    if (type) {
      queryParams.set("type", type);
    }

    const response = await this.get<any>(
      `/user/reviews?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Get user's favorites
   */
  async getUserFavorites(page: number = 1, limit: number = 20): Promise<any> {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    const response = await this.get<any>(
      `/user/favorites?${queryParams.toString()}`
    );
    return response.data;
  }

  /**
   * Update user preferences
   */
  async updatePreferences(preferences: any): Promise<void> {
    await this.put("/user/preferences", preferences);
  }

  /**
   * Get user preferences
   */
  async getPreferences(): Promise<any> {
    const response = await this.get<any>("/user/preferences");
    return response.data;
  }

  /**
   * Platform-specific avatar form data creation (to be implemented by platform clients)
   */
  protected abstract createAvatarFormData(image: any | string): any;
}
