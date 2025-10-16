import { supabase } from "./supabase";
import { useAuth } from "@/contexts/auth-context";

export interface FavoriteProperty {
  id: string;
  user_id: string;
  property_id: string;
  created_at: string;
}

export class FavoritesService {
  static async getFavorites(userId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from("user_favorites")
        .select("property_id")
        .eq("user_id", userId);

      if (error) {
        throw error;
      }
      return data?.map((fav) => fav.property_id) || [];
    } catch (error) {
      console.error("Error fetching favorites:", error);
      return [];
    }
  }

  static async addToFavorites(
    userId: string,
    propertyId: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase.from("user_favorites").insert({
        user_id: userId,
        property_id: propertyId,
      });

      if (error) {
        throw error;
      }
      return true;
    } catch (error) {
      console.error("Error adding to favorites:", error);
      return false;
    }
  }

  static async removeFromFavorites(
    userId: string,
    propertyId: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("user_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("property_id", propertyId);

      if (error) {
        throw error;
      }
      return true;
    } catch (error) {
      console.error("Error removing from favorites:", error);
      return false;
    }
  }

  static async getFavoriteProperties(userId: string) {
    try {
      const { data, error } = await supabase
        .from("user_favorites")
        .select(
          `
          *,
          property:properties(
            *,
            host:profiles!properties_host_id_fkey(*)
          )
        `
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      // Calculate average ratings for each property
      const propertiesWithRatings = await Promise.all(
        (data || []).map(async (favorite) => {
          const { data: reviews } = await supabase
            .from("reviews")
            .select("rating")
            .eq("property_id", favorite.property.id)
            .eq("review_type", "guest_to_host");

          const ratings = reviews || [];
          const average_rating =
            ratings.length > 0
              ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
              : null;

          return {
            ...favorite,
            property: {
              ...favorite.property,
              average_rating,
              review_count: ratings.length,
            },
          };
        })
      );

      return propertiesWithRatings;
    } catch (error) {
      console.error("Error fetching favorite properties:", error);
      return [];
    }
  }

  static async getFavoriteCount(propertyId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from("user_favorites")
        .select("*", { count: "exact", head: true })
        .eq("property_id", propertyId);

      if (error) {
        throw error;
      }
      return count || 0;
    } catch (error) {
      console.error("Error fetching favorite count:", error);
      return 0;
    }
  }
}

// Mock favorites for development mode
export const mockFavorites = {
  getFavorites: (userId: string): string[] => {
    const favorites = localStorage.getItem(`mock_favorites_${userId}`);
    return favorites ? JSON.parse(favorites) : [];
  },

  addToFavorites: (userId: string, propertyId: string): boolean => {
    const favorites = mockFavorites.getFavorites(userId);
    if (!favorites.includes(propertyId)) {
      favorites.push(propertyId);
      localStorage.setItem(
        `mock_favorites_${userId}`,
        JSON.stringify(favorites)
      );
    }
    return true;
  },

  removeFromFavorites: (userId: string, propertyId: string): boolean => {
    const favorites = mockFavorites.getFavorites(userId);
    const filtered = favorites.filter((id) => id !== propertyId);
    localStorage.setItem(`mock_favorites_${userId}`, JSON.stringify(filtered));
    return true;
  },

  getFavoriteProperties: async (userId: string) => {
    const favorites = mockFavorites.getFavorites(userId);
    const { mockProperties } = await import("./mock-auth");

    return favorites
      .map((propertyId) => {
        const property = mockProperties.find((p) => p.id === propertyId);
        return property
          ? {
              id: `fav_${propertyId}`,
              user_id: userId,
              property_id: propertyId,
              created_at: new Date().toISOString(),
              property,
            }
          : null;
      })
      .filter(Boolean);
  },
};
