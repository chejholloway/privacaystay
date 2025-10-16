/**
 * Favorites API Service for TanStack Query integration
 * Handles user favorites/wishlist operations with optimistic updates and proper error handling
 */

import { BaseAPIService, APIError, APIResponse } from "./base-api-service";
import { supabase } from "@/lib/supabase";
import { Property } from "@/types";

// Favorite operation parameters
export interface FavoriteToggleParams {
  propertyId: string;
  action: "add" | "remove";
}

// Favorites list parameters
export interface FavoritesListParams {
  page?: number;
  limit?: number;
  sortBy?: "created_at" | "property_title" | "property_price";
  sortOrder?: "asc" | "desc";
}

/**
 * Favorites API Service class
 * Extends BaseAPIService with favorites-specific functionality
 */
export class FavoritesAPIService extends BaseAPIService {
  /**
   * Get user's favorite properties
   */
  static async getUserFavorites(
    userId: string,
    params: FavoritesListParams = {}
  ): Promise<APIResponse<Property[]>> {
    const {
      page = 1,
      limit = 20,
      sortBy = "created_at",
      sortOrder = "desc",
    } = params;

    if (!userId) {
      throw new APIError("User ID is required", 400, "MISSING_USER_ID");
    }

    // Validate pagination
    this.validatePagination(page, limit);

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only access their own favorites
      if (session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to access these favorites",
          403,
          "UNAUTHORIZED"
        );
      }

      let query = supabase
        .from("user_favorites")
        .select(
          `
          id,
          created_at,
          property:properties(*)
        `
        )
        .eq("user_id", userId);

      // Apply sorting
      const sortField =
        sortBy === "property_title"
          ? "property.title"
          : sortBy === "property_price"
            ? "property.price_per_night"
            : "created_at";

      query = query.order(sortField, { ascending: sortOrder === "asc" });

      // Apply pagination
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      // Extract properties from favorites
      const properties: Property[] = (data || [])
        .map(
          (favorite: unknown) => (favorite as { property: unknown }).property
        )
        .filter(
          (property: unknown) =>
            property && (property as { is_active?: boolean }).is_active
        ) as Property[];

      return {
        data: properties,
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
   * Get user's favorite property IDs (for quick lookups)
   */
  static async getUserFavoriteIds(
    userId: string
  ): Promise<APIResponse<string[]>> {
    if (!userId) {
      throw new APIError("User ID is required", 400, "MISSING_USER_ID");
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only access their own favorites
      if (session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to access these favorites",
          403,
          "UNAUTHORIZED"
        );
      }

      const { data, error } = await supabase
        .from("user_favorites")
        .select("property_id")
        .eq("user_id", userId);

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      const favoriteIds = (data || []).map((favorite) => favorite.property_id);

      return {
        data: favoriteIds,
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
   * Add property to favorites
   */
  static async addToFavorites(
    userId: string,
    propertyId: string
  ): Promise<APIResponse<{ success: boolean }>> {
    if (!userId || !propertyId) {
      throw new APIError(
        "User ID and Property ID are required",
        400,
        "MISSING_PARAMETERS"
      );
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only modify their own favorites
      if (session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to modify these favorites",
          403,
          "UNAUTHORIZED"
        );
      }

      // Check if property exists and is active
      const { data: property, error: propertyError } = await supabase
        .from("properties")
        .select("id, is_active")
        .eq("id", propertyId)
        .single();

      if (propertyError) {
        if (propertyError.code === "PGRST116") {
          throw new APIError("Property not found", 404, "PROPERTY_NOT_FOUND");
        }
        throw APIError.fromSupabaseError(propertyError);
      }

      if (!property.is_active) {
        throw new APIError(
          "Property is not available",
          400,
          "PROPERTY_INACTIVE"
        );
      }

      // Check if already favorited
      const { data: existingFavorite } = await supabase
        .from("user_favorites")
        .select("id")
        .eq("user_id", userId)
        .eq("property_id", propertyId)
        .single();

      if (existingFavorite) {
        // Already favorited, return success
        return {
          data: { success: true },
          status: 200,
          message: "Property is already in favorites",
          meta: {
            timestamp: new Date().toISOString(),
          },
        };
      }

      // Add to favorites
      const { error: insertError } = await supabase
        .from("user_favorites")
        .insert({
          user_id: userId,
          property_id: propertyId,
          created_at: new Date().toISOString(),
        });

      if (insertError) {
        throw APIError.fromSupabaseError(insertError);
      }

      return {
        data: { success: true },
        status: 201,
        message: "Property added to favorites",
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
   * Remove property from favorites
   */
  static async removeFromFavorites(
    userId: string,
    propertyId: string
  ): Promise<APIResponse<{ success: boolean }>> {
    if (!userId || !propertyId) {
      throw new APIError(
        "User ID and Property ID are required",
        400,
        "MISSING_PARAMETERS"
      );
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only modify their own favorites
      if (session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to modify these favorites",
          403,
          "UNAUTHORIZED"
        );
      }

      const { error } = await supabase
        .from("user_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("property_id", propertyId);

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data: { success: true },
        status: 200,
        message: "Property removed from favorites",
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
   * Toggle favorite status (add or remove)
   */
  static async toggleFavorite(
    userId: string,
    propertyId: string
  ): Promise<APIResponse<{ success: boolean; action: "added" | "removed" }>> {
    if (!userId || !propertyId) {
      throw new APIError(
        "User ID and Property ID are required",
        400,
        "MISSING_PARAMETERS"
      );
    }

    try {
      // Check if currently favorited
      const favoriteIds = await this.getUserFavoriteIds(userId);
      const isFavorited = favoriteIds.data.includes(propertyId);

      if (isFavorited) {
        await this.removeFromFavorites(userId, propertyId);
        return {
          data: { success: true, action: "removed" },
          status: 200,
          message: "Property removed from favorites",
          meta: {
            timestamp: new Date().toISOString(),
          },
        };
      } else {
        await this.addToFavorites(userId, propertyId);
        return {
          data: { success: true, action: "added" },
          status: 200,
          message: "Property added to favorites",
          meta: {
            timestamp: new Date().toISOString(),
          },
        };
      }
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      throw APIError.fromSupabaseError(error);
    }
  }

  /**
   * Check if property is favorited by user
   */
  static async isFavorited(
    userId: string,
    propertyId: string
  ): Promise<APIResponse<{ isFavorited: boolean }>> {
    if (!userId || !propertyId) {
      throw new APIError(
        "User ID and Property ID are required",
        400,
        "MISSING_PARAMETERS"
      );
    }

    try {
      const favoriteIds = await this.getUserFavoriteIds(userId);
      const isFavorited = favoriteIds.data.includes(propertyId);

      return {
        data: { isFavorited },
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
   * Get favorites count for user
   */
  static async getFavoritesCount(
    userId: string
  ): Promise<APIResponse<{ count: number }>> {
    if (!userId) {
      throw new APIError("User ID is required", 400, "MISSING_USER_ID");
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only access their own favorites count
      if (session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to access this information",
          403,
          "UNAUTHORIZED"
        );
      }

      const { count, error } = await supabase
        .from("user_favorites")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId);

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data: { count: count || 0 },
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
   * Clear all favorites for user
   */
  static async clearAllFavorites(
    userId: string
  ): Promise<APIResponse<{ success: boolean }>> {
    if (!userId) {
      throw new APIError("User ID is required", 400, "MISSING_USER_ID");
    }

    try {
      const session = await this.getCurrentSession();
      if (!session?.user) {
        throw new APIError("Authentication required", 401, "AUTH_REQUIRED");
      }

      // Ensure user can only clear their own favorites
      if (session.user.id !== userId) {
        throw new APIError(
          "Unauthorized to modify these favorites",
          403,
          "UNAUTHORIZED"
        );
      }

      const { error } = await supabase
        .from("user_favorites")
        .delete()
        .eq("user_id", userId);

      if (error) {
        throw APIError.fromSupabaseError(error);
      }

      return {
        data: { success: true },
        status: 200,
        message: "All favorites cleared",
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
}
