"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { FavoritesService, mockFavorites } from "@/lib/favorites";
import { useToast } from "@/hooks/use-toast";
import { queryKeys } from "@/lib/query-keys";
import { useOptimisticSearch } from "./use-property-search";
import { useOptimisticErrorHandling } from "./use-optimistic-error-handling";

interface FavoriteMutationContext {
  previousFavorites: string[];
  previousSearchResults?: unknown[];
}

export function useOptimisticFavorites() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { syncFavoriteUpdate } = useOptimisticSearch();
  const { handleOptimisticError, retryWithBackoff } =
    useOptimisticErrorHandling();

  // Check if we're in development mode with mock auth
  const isUsingMockAuth = () => {
    return localStorage.getItem("mock_user") !== null;
  };

  // Query for favorites list
  const favoritesQuery = useQuery({
    queryKey: queryKeys.users.favorites(user?.id || ""),
    queryFn: async () => {
      if (!user) return [];

      if (isUsingMockAuth()) {
        return mockFavorites.getFavorites(user.id);
      } else {
        return await FavoritesService.getFavorites(user.id);
      }
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Optimistic add to favorites mutation
  const addToFavoritesMutation = useMutation({
    mutationFn: async (propertyId: string) => {
      if (!user) throw new Error("User not authenticated");

      if (isUsingMockAuth()) {
        const success = mockFavorites.addToFavorites(user.id, propertyId);
        if (!success) throw new Error("Failed to add to favorites");
        return propertyId;
      } else {
        const success = await FavoritesService.addToFavorites(
          user.id,
          propertyId
        );
        if (!success) throw new Error("Failed to add to favorites");
        return propertyId;
      }
    },
    onMutate: async (propertyId: string): Promise<FavoriteMutationContext> => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: queryKeys.users.favorites(user?.id || ""),
      });

      // Snapshot the previous value
      const previousFavorites =
        queryClient.getQueryData<string[]>(
          queryKeys.users.favorites(user?.id || "")
        ) || [];

      // Optimistically update favorites list
      queryClient.setQueryData<string[]>(
        queryKeys.users.favorites(user?.id || ""),
        (old) => [...(old || []), propertyId]
      );

      // Optimistically update search results
      syncFavoriteUpdate(propertyId, true);

      return { previousFavorites };
    },
    onError: (error, propertyId, context) => {
      // Use enhanced error handling
      handleOptimisticError(
        error as Error,
        {
          operation: "favorite",
          propertyId,
          previousData: {
            userId: user?.id,
            favorites: context?.previousFavorites,
            wasFavorited: false,
          },
        },
        () => addToFavoritesMutation.mutate(propertyId)
      );
    },
    onSuccess: (propertyId) => {
      toast({
        title: "Added to favorites",
        description: "Property saved to your wishlist",
      });
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.favorites(user?.id || ""),
      });
    },
  });

  // Optimistic remove from favorites mutation
  const removeFromFavoritesMutation = useMutation({
    mutationFn: async (propertyId: string) => {
      if (!user) throw new Error("User not authenticated");

      if (isUsingMockAuth()) {
        const success = mockFavorites.removeFromFavorites(user.id, propertyId);
        if (!success) throw new Error("Failed to remove from favorites");
        return propertyId;
      } else {
        const success = await FavoritesService.removeFromFavorites(
          user.id,
          propertyId
        );
        if (!success) throw new Error("Failed to remove from favorites");
        return propertyId;
      }
    },
    onMutate: async (propertyId: string): Promise<FavoriteMutationContext> => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: queryKeys.users.favorites(user?.id || ""),
      });

      // Snapshot the previous value
      const previousFavorites =
        queryClient.getQueryData<string[]>(
          queryKeys.users.favorites(user?.id || "")
        ) || [];

      // Optimistically update favorites list
      queryClient.setQueryData<string[]>(
        queryKeys.users.favorites(user?.id || ""),
        (old) => (old || []).filter((id) => id !== propertyId)
      );

      // Optimistically update search results
      syncFavoriteUpdate(propertyId, false);

      return { previousFavorites };
    },
    onError: (error, propertyId, context) => {
      // Use enhanced error handling
      handleOptimisticError(
        error as Error,
        {
          operation: "favorite",
          propertyId,
          previousData: {
            userId: user?.id,
            favorites: context?.previousFavorites,
            wasFavorited: true,
          },
        },
        () => removeFromFavoritesMutation.mutate(propertyId)
      );
    },
    onSuccess: (propertyId) => {
      toast({
        title: "Removed from favorites",
        description: "Property removed from your wishlist",
      });
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.favorites(user?.id || ""),
      });
    },
  });

  // Helper functions
  const favorites = favoritesQuery.data || [];

  const isFavorite = (propertyId: string) => {
    return favorites.includes(propertyId);
  };

  const toggleFavorite = async (propertyId: string) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Authentication required",
        description: "Please log in to save favorites",
      });
      return false;
    }

    const isCurrentlyFavorite = isFavorite(propertyId);

    if (isCurrentlyFavorite) {
      removeFromFavoritesMutation.mutate(propertyId);
    } else {
      addToFavoritesMutation.mutate(propertyId);
    }

    return true;
  };

  const addToFavorites = async (propertyId: string) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Authentication required",
        description: "Please log in to save favorites",
      });
      return false;
    }

    addToFavoritesMutation.mutate(propertyId);
    return true;
  };

  const removeFromFavorites = async (propertyId: string) => {
    if (!user) return false;

    removeFromFavoritesMutation.mutate(propertyId);
    return true;
  };

  return {
    favorites,
    loading: favoritesQuery.isLoading,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorite,
    refreshFavorites: () => favoritesQuery.refetch(),

    // Mutation states for UI feedback
    isAddingToFavorites: addToFavoritesMutation.isPending,
    isRemovingFromFavorites: removeFromFavoritesMutation.isPending,
    isMutating:
      addToFavoritesMutation.isPending || removeFromFavoritesMutation.isPending,
  };
}
