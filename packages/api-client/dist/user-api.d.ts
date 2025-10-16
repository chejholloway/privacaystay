import type { User } from "@vacation-rental/shared-types";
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
export declare abstract class UserAPI extends BaseAPIClient {
    /**
     * Get current user profile
     */
    getCurrentUser(): Promise<User>;
    /**
     * Update user profile
     */
    updateProfile(params: UserProfileUpdateParams): Promise<User>;
    /**
     * Update user password
     */
    updatePassword(params: PasswordUpdateParams): Promise<void>;
    /**
     * Upload user avatar
     */
    uploadAvatar(image: any | string): Promise<string>;
    /**
     * Delete user account
     */
    deleteAccount(): Promise<void>;
    /**
     * Get user by ID (public profile)
     */
    getUserById(id: string): Promise<Partial<User>>;
    /**
     * Get user's properties (if host)
     */
    getUserProperties(userId?: string): Promise<any[]>;
    /**
     * Get user's bookings
     */
    getUserBookings(status?: string, page?: number, limit?: number): Promise<any>;
    /**
     * Get user's reviews
     */
    getUserReviews(type?: "received" | "given", page?: number, limit?: number): Promise<any>;
    /**
     * Get user's favorites
     */
    getUserFavorites(page?: number, limit?: number): Promise<any>;
    /**
     * Update user preferences
     */
    updatePreferences(preferences: any): Promise<void>;
    /**
     * Get user preferences
     */
    getPreferences(): Promise<any>;
    /**
     * Platform-specific avatar form data creation (to be implemented by platform clients)
     */
    protected abstract createAvatarFormData(image: any | string): any;
}
