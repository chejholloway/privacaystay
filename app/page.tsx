"use client";

import { useState, useMemo } from "react";
import { SearchFilters } from "@/types";
import { DEFAULT_SEARCH_FILTERS } from "@/types/search";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { ViewToggle } from "@/components/view-toggle";
import { SuspensePaginatedPropertyGrid } from "@/components/suspense-wrappers";
import { PropertyList } from "@/components/property-list";
import { useViewPreference } from "@/hooks/use-view-preference";
import { useEffect } from "react";

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [localFilters, setLocalFilters] = useState({
    minPrice: 0,
    maxPrice: 1000,
    bedrooms: 0,
    bathrooms: 0,
    guests: 1,
  });
  const [isHydrated, setIsHydrated] = useState(false);

  const { currentView, setViewPreference, isLoaded } =
    useViewPreference("grid");

  // Prevent hydration mismatch
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Convert local filters to SearchFilters format for TanStack Query
  const searchFilters: SearchFilters = useMemo(
    () => ({
      ...DEFAULT_SEARCH_FILTERS,
      location: searchQuery || undefined,
      minPrice: localFilters.minPrice > 0 ? localFilters.minPrice : undefined,
      maxPrice:
        localFilters.maxPrice < 1000 ? localFilters.maxPrice : undefined,
      bedrooms: localFilters.bedrooms > 0 ? localFilters.bedrooms : undefined,
      bathrooms:
        localFilters.bathrooms > 0 ? localFilters.bathrooms : undefined,
      guests: localFilters.guests,
      adults: localFilters.guests,
      sortBy: "relevance",
      viewType: currentView,
    }),
    [searchQuery, localFilters, currentView]
  );

  // Handle filter changes
  const handleFiltersChange = (newFilters: SearchFilters) => {
    // Update local filters from SearchFilters
    setLocalFilters({
      minPrice: newFilters.minPrice || 0,
      maxPrice: newFilters.maxPrice || 1000,
      bedrooms: newFilters.bedrooms || 0,
      bathrooms: newFilters.bathrooms || 0,
      guests: newFilters.guests,
    });

    if (newFilters.location !== searchQuery) {
      setSearchQuery(newFilters.location || "");
    }
  };

  return (
    <div className="bg-slate-50">
      <div className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Discover Your Next Stay</h1>
          <p className="text-slate-600">
            Exclusive vacation rentals for our private community
          </p>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
            <Input
              placeholder="Search by location or property name..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription>Refine your search results</SheetDescription>
              </SheetHeader>
              <div className="space-y-6 mt-6">
                <div className="space-y-2">
                  <Label>Price Range (per night)</Label>
                  <div className="flex items-center gap-4">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={localFilters.minPrice}
                      onChange={(e) =>
                        setLocalFilters({
                          ...localFilters,
                          minPrice: Number(e.target.value),
                        })
                      }
                    />
                    <span>-</span>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={localFilters.maxPrice}
                      onChange={(e) =>
                        setLocalFilters({
                          ...localFilters,
                          maxPrice: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Guests: {localFilters.guests}</Label>
                  <Slider
                    value={[localFilters.guests]}
                    onValueChange={(value) =>
                      setLocalFilters({ ...localFilters, guests: value[0] })
                    }
                    max={20}
                    min={1}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <Label>
                    Bedrooms:{" "}
                    {localFilters.bedrooms === 0
                      ? "Any"
                      : localFilters.bedrooms}
                  </Label>
                  <Slider
                    value={[localFilters.bedrooms]}
                    onValueChange={(value) =>
                      setLocalFilters({ ...localFilters, bedrooms: value[0] })
                    }
                    max={10}
                    min={0}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <Label>
                    Bathrooms:{" "}
                    {localFilters.bathrooms === 0
                      ? "Any"
                      : localFilters.bathrooms}
                  </Label>
                  <Slider
                    value={[localFilters.bathrooms]}
                    onValueChange={(value) =>
                      setLocalFilters({ ...localFilters, bathrooms: value[0] })
                    }
                    max={10}
                    min={0}
                    step={0.5}
                  />
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setLocalFilters({
                      minPrice: 0,
                      maxPrice: 1000,
                      bedrooms: 0,
                      bathrooms: 0,
                      guests: 1,
                    });
                    setSearchQuery("");
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Results Header with View Toggle */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          {isHydrated && isLoaded && (
            <ViewToggle
              currentView={currentView}
              onViewChange={setViewPreference}
            />
          )}
        </div>

        {/* Property Display */}
        {isHydrated ? (
          currentView === "grid" ? (
            <SuspensePaginatedPropertyGrid
              filters={searchFilters}
              pageSize={9}
              onFiltersChange={handleFiltersChange}
              className="mb-8"
            />
          ) : (
            <PropertyList
              properties={[]} // TODO: Implement paginated list view
              loading={false}
            />
          )
        ) : (
          // Show loading skeleton during hydration
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-slate-200 h-48 w-full rounded-lg mb-4" />
                <div className="space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
