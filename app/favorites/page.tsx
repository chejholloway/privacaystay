"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/protected-route";
import { PropertyCard } from "@/components/property-card";
import { useAuth } from "@/contexts/auth-context";
import { FavoritesService, mockFavorites } from "@/lib/favorites";
import { Property } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Search } from "lucide-react";

interface FavoriteWithProperty {
  id: string;
  property: Property;
  created_at: string;
}

export default function FavoritesPage() {
  const { user } = useAuth();
  const [favoriteProperties, setFavoriteProperties] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

  // Check if we're in development mode with mock auth
  const isUsingMockAuth = () => {
    return localStorage.getItem("mock_user") !== null;
  };

  useEffect(() => {
    if (user) {
      loadFavoriteProperties();
    }
  }, [user]); // loadFavoriteProperties is stable, no need to include

  const loadFavoriteProperties = async () => {
    if (!user) {
      return;
    }

    try {
      setLoading(true);
      let favorites;

      if (isUsingMockAuth()) {
        favorites = await mockFavorites.getFavoriteProperties(user.id);
      } else {
        favorites = await FavoritesService.getFavoriteProperties(user.id);
      }

      setFavoriteProperties(favorites);
    } catch (_error) {
      // Error: "Error loading favorite properties:", error
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Heart className="h-8 w-8 text-red-500 fill-red-500" />
              <h1 className="text-4xl font-bold">Your Wishlist</h1>
            </div>
            <p className="text-slate-600">
              {favoriteProperties.length === 0
                ? "Save properties you love to view them later"
                : `${favoriteProperties.length} saved ${favoriteProperties.length === 1 ? "property" : "properties"}`}
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-slate-200 h-64 rounded-t-lg"></div>
                  <div className="bg-white p-4 rounded-b-lg space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : favoriteProperties.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="max-w-md mx-auto">
                  <Heart className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">
                    No favorites yet
                  </h3>
                  <p className="text-slate-500 mb-6">
                    Start exploring properties and save the ones you love by
                    clicking the heart icon.
                  </p>
                  <Link href="/">
                    <Button className="gap-2">
                      <Search className="h-4 w-4" />
                      Browse Properties
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <p className="text-slate-600">
                    Showing {favoriteProperties.length} saved{" "}
                    {favoriteProperties.length === 1
                      ? "property"
                      : "properties"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={loadFavoriteProperties}
                  className="gap-2"
                >
                  <Heart className="h-4 w-4" />
                  Refresh
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {(favoriteProperties as FavoriteWithProperty[]).map(
                  (favorite) => (
                    <div key={favorite.id} className="relative">
                      <PropertyCard property={favorite.property as Property} />
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full p-1">
                        <div className="text-xs text-slate-500 px-2 py-1">
                          Saved{" "}
                          {new Date(favorite.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
