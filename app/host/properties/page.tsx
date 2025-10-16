"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import { Property } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, CreditCard as Edit, Eye, EyeOff, Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { FavoritesService } from "@/lib/favorites";

export default function HostPropertiesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [favoriteCounts, setFavoriteCounts] = useState<Record<string, number>>(
    {}
  );

  useEffect(() => {
    if (user && !user.is_host) {
      router.push("/profile");
    } else if (user) {
      loadProperties();
    }
  }, [user, router]); // loadProperties is stable, no need to include

  async function loadProperties() {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .eq("host_id", user!.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }
      setProperties(data as Property[]);

      // Load favorite counts for each property
      const counts: Record<string, number> = {};
      for (const property of data || []) {
        try {
          const count = await FavoritesService.getFavoriteCount(property.id);
          counts[property.id] = count;
        } catch (error) {
          console.error(
            `Error loading favorite count for property ${property.id}:`,
            error
          );
          counts[property.id] = 0;
        }
      }
      setFavoriteCounts(counts);
    } catch (error) {
      console.error("Error loading properties:", error);
    } finally {
      setLoading(false);
    }
  }

  async function togglePropertyStatus(
    propertyId: string,
    currentStatus: boolean
  ) {
    try {
      const { error } = await supabase
        .from("properties")
        .update({ is_active: !currentStatus })
        .eq("id", propertyId);

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: `Property ${!currentStatus ? "activated" : "deactivated"}`,
      });

      loadProperties();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update property",
      });
    }
  }

  if (!user?.is_host) {
    return null;
  }

  return (
    <ProtectedRoute>
      <div className="bg-slate-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl font-bold">My Properties</h1>
            <Link href="/host/properties/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Property
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-slate-200 h-48 rounded-t-lg"></div>
                  <div className="bg-white p-4 rounded-b-lg space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : properties.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <p className="text-slate-500 mb-4">
                  You haven&apos;t listed any properties yet
                </p>
                <Link href="/host/properties/new">
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Listing
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((property) => {
                const images = property.images as string[];
                const mainImage =
                  images && images.length > 0
                    ? images[0]
                    : "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800";

                return (
                  <Card key={property.id} className="overflow-hidden">
                    <div
                      className="h-48 bg-cover bg-center"
                      style={{ backgroundImage: `url(${mainImage})` }}
                    >
                      <div className="p-4 flex justify-end">
                        <Badge
                          variant={property.is_active ? "default" : "secondary"}
                        >
                          {property.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-2 line-clamp-1">
                        {property.title}
                      </h3>
                      <p className="text-slate-600 mb-2 line-clamp-2">
                        {property.description}
                      </p>
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-lg font-bold">
                          ${property.price_per_night}/night
                        </p>
                        <div className="flex items-center gap-1 text-sm text-slate-500">
                          <Heart className="h-4 w-4 fill-red-500 text-red-500" />
                          <span>{favoriteCounts[property.id] || 0}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Link
                          href={`/properties/${property.id}`}
                          className="flex-1"
                        >
                          <Button variant="outline" className="w-full">
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </Button>
                        </Link>
                        <Link
                          href={`/host/properties/${property.id}/edit`}
                          className="flex-1"
                        >
                          <Button variant="outline" className="w-full">
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            togglePropertyStatus(
                              property.id,
                              property.is_active
                            )
                          }
                        >
                          {property.is_active ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
