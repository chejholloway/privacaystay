import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { FavoritesService, mockFavorites } from "@/lib/favorites";
import { useToast } from "@/hooks/use-toast";

export function useFavorites() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Check if we're in development mode with mock auth
  const isUsingMockAuth = () => {
    return localStorage.getItem("mock_user") !== null;
  };

  useEffect(() => {
    if (user) {
      loadFavorites();
    }
  }, [user]);

  const loadFavorites = async () => {
    if (!user) return;

    try {
      setLoading(true);
      let userFavorites: string[];

      if (isUsingMockAuth()) {
        userFavorites = mockFavorites.getFavorites(user.id);
      } else {
        userFavorites = await FavoritesService.getFavorites(user.id);
      }

      setFavorites(userFavorites);
    } catch (error) {
      console.error("Error loading favorites:", error);
    } finally {
      setLoading(false);
    }
  };

  const addToFavorites = async (propertyId: string) => {
    if (!user) return false;

    try {
      let success: boolean;

      if (isUsingMockAuth()) {
        success = mockFavorites.addToFavorites(user.id, propertyId);
      } else {
        success = await FavoritesService.addToFavorites(user.id, propertyId);
      }

      if (success) {
        setFavorites((prev) => [...prev, propertyId]);
        toast({
          title: "Added to favorites",
          description: "Property saved to your wishlist",
        });
        return true;
      }
    } catch (error) {
      console.error("Error adding to favorites:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to add property to favorites",
      });
    }
    return false;
  };

  const removeFromFavorites = async (propertyId: string) => {
    if (!user) return false;

    try {
      let success: boolean;

      if (isUsingMockAuth()) {
        success = mockFavorites.removeFromFavorites(user.id, propertyId);
      } else {
        success = await FavoritesService.removeFromFavorites(
          user.id,
          propertyId
        );
      }

      if (success) {
        setFavorites((prev) => prev.filter((id) => id !== propertyId));
        toast({
          title: "Removed from favorites",
          description: "Property removed from your wishlist",
        });
        return true;
      }
    } catch (error) {
      console.error("Error removing from favorites:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to remove property from favorites",
      });
    }
    return false;
  };

  const toggleFavorite = async (propertyId: string) => {
    const isFavorite = favorites.includes(propertyId);

    if (isFavorite) {
      return await removeFromFavorites(propertyId);
    } else {
      return await addToFavorites(propertyId);
    }
  };

  const isFavorite = (propertyId: string) => {
    return favorites.includes(propertyId);
  };

  return {
    favorites,
    loading,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorite,
    refreshFavorites: loadFavorites,
  };
}
