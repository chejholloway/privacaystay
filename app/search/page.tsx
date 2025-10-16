"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { AdvancedSearch } from "@/components/search/advanced-search";
import { PaginatedPropertyGrid } from "@/components/paginated-property-grid";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  Bookmark,
  History,
  TrendingUp,
  MapPin,
  Calendar,
  Users,
} from "lucide-react";
import { Property } from "@/types";
import {
  SearchFilters,
  SearchResponse,
  DEFAULT_SEARCH_FILTERS,
} from "@/types/search";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [filters, setFilters] = useState<SearchFilters>(() => {
    // Initialize filters from URL params
    const initialFilters = { ...DEFAULT_SEARCH_FILTERS };

    // Parse URL parameters
    const location = searchParams.get("location");
    const checkIn = searchParams.get("checkIn");
    const checkOut = searchParams.get("checkOut");
    const guests = searchParams.get("guests");
    const adults = searchParams.get("adults");
    const children = searchParams.get("children");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const propertyTypes = searchParams.get("propertyTypes");
    const sortBy = searchParams.get("sortBy");
    const viewType = searchParams.get("viewType");

    if (location) {
      initialFilters.location = location;
    }
    if (checkIn) {
      initialFilters.checkIn = checkIn;
    }
    if (checkOut) {
      initialFilters.checkOut = checkOut;
    }
    if (guests) {
      initialFilters.guests = parseInt(guests, 10);
    }
    if (adults) {
      initialFilters.adults = parseInt(adults, 10);
    }
    if (children) {
      initialFilters.children = parseInt(children, 10);
    }
    if (minPrice) {
      initialFilters.minPrice = parseInt(minPrice, 10);
    }
    if (maxPrice) {
      initialFilters.maxPrice = parseInt(maxPrice, 10);
    }
    if (propertyTypes) {
      initialFilters.propertyTypes = propertyTypes.split(",") as string[];
    }
    if (sortBy) {
      initialFilters.sortBy = sortBy as
        | "relevance"
        | "price_low"
        | "price_high"
        | "rating"
        | "newest";
    }
    if (viewType) {
      initialFilters.viewType = viewType as "grid" | "list" | "map";
    }

    return initialFilters;
  });

  const [loading, setLoading] = useState(false);
  const [savedSearches, setSavedSearches] = useState<unknown[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [popularDestinations] = useState([
    "San Francisco, CA",
    "New York, NY",
    "Los Angeles, CA",
    "Miami, FL",
    "Austin, TX",
    "Seattle, WA",
  ]);

  // Load initial data
  useEffect(() => {
    loadSavedSearches();
    loadRecentSearches();
  }, []); // Only run on mount

  // Update URL when filters change
  useEffect(() => {
    updateURL();
  }, [filters]);

  const updateURL = () => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            params.set(key, value.join(","));
          }
        } else {
          params.set(key, String(value));
        }
      }
    });

    const newURL = params.toString()
      ? `/search?${params.toString()}`
      : "/search";
    router.replace(newURL, { scroll: false });
  };

  const loadSavedSearches = async () => {
    if (!user) {
      return;
    }

    try {
      const response = await fetch("/api/search/saved");
      if (response.ok) {
        const data = await response.json();
        setSavedSearches(data);
      }
    } catch (error) {
      console.error("Error loading saved searches:", error);
    }
  };

  const loadRecentSearches = () => {
    try {
      const recent = localStorage.getItem("recentSearches");
      if (recent) {
        setRecentSearches(JSON.parse(recent));
      }
    } catch (error) {
      console.error("Error loading recent searches:", error);
    }
  };

  const saveRecentSearch = (searchTerm: string) => {
    if (!searchTerm.trim()) {
      return;
    }

    try {
      const recent = [...recentSearches];
      const index = recent.indexOf(searchTerm);

      if (index > -1) {
        recent.splice(index, 1);
      }

      recent.unshift(searchTerm);
      const updatedRecent = recent.slice(0, 5); // Keep only 5 recent searches

      setRecentSearches(updatedRecent);
      localStorage.setItem("recentSearches", JSON.stringify(updatedRecent));
    } catch (error) {
      console.error("Error saving recent search:", error);
    }
  };

  // Save to recent searches when location changes
  useEffect(() => {
    if (filters.location) {
      saveRecentSearch(filters.location);
    }
  }, [filters.location]);

  const handleFiltersChange = (newFilters: SearchFilters) => {
    setFilters(newFilters);
  };

  const handleSearch = () => {
    // TanStack Query will handle the search automatically when filters change
    // Just ensure the filters are updated
    setFilters({ ...filters });
  };

  // Removed handleLoadMore - TanStack Query handles pagination

  const handleSavedSearchClick = (savedSearch: unknown) => {
    setFilters(savedSearch.filters);
  };

  const handleRecentSearchClick = (location: string) => {
    setFilters({ ...filters, location });
  };

  const handlePopularDestinationClick = (destination: string) => {
    setFilters({ ...filters, location: destination });
  };

  const saveCurrentSearch = async () => {
    if (!user || !filters.location) {
      toast({
        variant: "destructive",
        title: "Cannot save search",
        description: "Please log in and enter a location to save this search.",
      });
      return;
    }

    try {
      const response = await fetch("/api/search/saved", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `Search in ${filters.location}`,
          filters,
        }),
      });

      if (response.ok) {
        toast({
          title: "Search saved",
          description: "You can access this search from your saved searches.",
        });
        loadSavedSearches();
      } else {
        throw new Error("Failed to save search");
      }
    } catch (error) {
      console.error("Error saving search:", error);
      toast({
        variant: "destructive",
        title: "Failed to save search",
        description: "Please try again.",
      });
    }
  };

  const hasActiveSearch =
    filters.location ||
    filters.checkIn ||
    filters.checkOut ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.propertyTypes?.length ||
    filters.guests > 1 ||
    filters.bedrooms ||
    filters.bathrooms;

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Search Interface */}
          <AdvancedSearch
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onSearch={handleSearch}
            loading={loading}
            resultCount={0} // Will be handled by PaginatedPropertyGrid
            className="mb-8"
          />

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Save Search */}
              {hasActiveSearch && user && (
                <Card>
                  <CardContent className="p-4">
                    <Button
                      onClick={saveCurrentSearch}
                      variant="outline"
                      className="w-full"
                    >
                      <Bookmark className="mr-2 h-4 w-4" />
                      Save Search
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Saved Searches */}
              {savedSearches.length > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <Bookmark className="h-4 w-4" />
                      Saved Searches
                    </h3>
                    <div className="space-y-2">
                      {savedSearches.slice(0, 5).map((search) => (
                        <button
                          key={search.id}
                          onClick={() => handleSavedSearchClick(search)}
                          className="w-full text-left p-2 rounded hover:bg-slate-50 transition-colors"
                        >
                          <div className="font-medium text-sm">
                            {search.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {search.filters.location || "Any location"}
                          </div>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <History className="h-4 w-4" />
                      Recent Searches
                    </h3>
                    <div className="space-y-2">
                      {recentSearches.map((location, index) => (
                        <button
                          key={index}
                          onClick={() => handleRecentSearchClick(location)}
                          className="w-full text-left p-2 rounded hover:bg-slate-50 transition-colors flex items-center gap-2"
                        >
                          <MapPin className="h-3 w-3 text-slate-400" />
                          <span className="text-sm">{location}</span>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Popular Destinations */}
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Popular Destinations
                  </h3>
                  <div className="space-y-2">
                    {popularDestinations.map((destination, index) => (
                      <button
                        key={index}
                        onClick={() =>
                          handlePopularDestinationClick(destination)
                        }
                        className="w-full text-left p-2 rounded hover:bg-slate-50 transition-colors flex items-center gap-2"
                      >
                        <MapPin className="h-3 w-3 text-slate-400" />
                        <span className="text-sm">{destination}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {hasActiveSearch ? (
                <PaginatedPropertyGrid
                  filters={filters}
                  pageSize={9}
                  onFiltersChange={handleFiltersChange}
                  className="mb-8"
                />
              ) : (
                /* Welcome State */
                <div className="text-center py-12">
                  <div className="max-w-md mx-auto">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Search className="h-8 w-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-4">
                      Find your perfect stay
                    </h2>
                    <p className="text-slate-600 mb-8">
                      Search through thousands of unique properties and find the
                      perfect place for your next trip.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <MapPin className="h-6 w-6 text-blue-600" />
                        </div>
                        <span className="font-medium">Choose Location</span>
                        <span className="text-slate-500 text-center">
                          Search by city, landmark, or address
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                          <Calendar className="h-6 w-6 text-green-600" />
                        </div>
                        <span className="font-medium">Select Dates</span>
                        <span className="text-slate-500 text-center">
                          Pick your check-in and check-out dates
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                          <Users className="h-6 w-6 text-purple-600" />
                        </div>
                        <span className="font-medium">Add Guests</span>
                        <span className="text-slate-500 text-center">
                          Specify number of guests and pets
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-slate-50 min-h-screen">
          <div className="container mx-auto px-4 py-8">
            <div className="animate-pulse space-y-8">
              <div className="h-20 bg-slate-200 rounded-lg" />
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1 space-y-4">
                  <div className="h-32 bg-slate-200 rounded-lg" />
                  <div className="h-48 bg-slate-200 rounded-lg" />
                </div>
                <div className="lg:col-span-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="space-y-2">
                        <div className="h-48 bg-slate-200 rounded-lg" />
                        <div className="h-4 bg-slate-200 rounded w-3/4" />
                        <div className="h-3 bg-slate-200 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
