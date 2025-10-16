"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Heart,
  Star,
  MapPin,
  Users,
  Bed,
  Bath,
  Wifi,
  Car,
  Utensils,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Property } from "@/types";
import { SearchFilters } from "@/types/search";
import { FavoritesButton } from "@/components/favorites-button";
import { PropertyAmenities } from "@/components/property-amenities";
import { MapSearch } from "./map-search";
import Link from "next/link";

interface SearchResultsProps {
  properties: Property[];
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  loading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  totalCount?: number;
  className?: string;
}

interface PropertyCardProps {
  property: Property & { total_price?: number };
  viewType: "grid" | "list";
  showFullDetails?: boolean;
}

function PropertyCard({ property, viewType }: PropertyCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const images = property.images as string[];
  const propertyImages =
    images && images.length > 0
      ? images
      : [
          "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800",
        ];

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % propertyImages.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(
      (prev) => (prev - 1 + propertyImages.length) % propertyImages.length
    );
  };

  const amenities = property.amenities as string[];
  const topAmenities = amenities?.slice(0, 3) || [];

  if (viewType === "list") {
    return (
      <Card className="overflow-hidden hover:shadow-lg transition-shadow">
        <CardContent className="p-0">
          <div className="flex flex-col md:flex-row">
            {/* Image Section */}
            <div className="relative md:w-80 h-48 md:h-auto group">
              <div
                className="w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage: `url(${propertyImages[currentImageIndex]})`,
                }}
              />

              {propertyImages.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={prevImage}
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={nextImage}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>

                  <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex gap-1">
                    {propertyImages.map((_, index) => (
                      <div
                        key={index}
                        className={cn(
                          "w-1.5 h-1.5 rounded-full transition-colors",
                          index === currentImageIndex
                            ? "bg-white"
                            : "bg-white/50"
                        )}
                      />
                    ))}
                  </div>
                </>
              )}

              <div className="absolute top-3 right-3">
                <FavoritesButton propertyId={property.id} />
              </div>
            </div>

            {/* Content Section */}
            <div className="flex-1 p-6">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <Link href={`/properties/${property.id}`}>
                    <h3 className="text-lg font-semibold hover:text-primary transition-colors line-clamp-1">
                      {property.title}
                    </h3>
                  </Link>
                  <div className="flex items-center gap-1 text-slate-600 mt-1">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm">
                      {property.city}, {property.state}
                    </span>
                  </div>
                </div>

                {property.average_rating && (
                  <div className="flex items-center gap-1 ml-4">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium">
                      {property.average_rating.toFixed(1)}
                    </span>
                    <span className="text-sm text-slate-500">
                      ({property.review_count})
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  <span>{property.max_guests} guests</span>
                </div>
                <div className="flex items-center gap-1">
                  <Bed className="h-4 w-4" />
                  <span>
                    {property.bedrooms} bed{property.bedrooms !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Bath className="h-4 w-4" />
                  <span>
                    {property.bathrooms} bath
                    {property.bathrooms !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              {topAmenities.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {topAmenities.map((amenity, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {amenity}
                    </Badge>
                  ))}
                  {amenities && amenities.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{amenities.length - 3} more
                    </Badge>
                  )}
                </div>
              )}

              <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                {property.description}
              </p>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-lg font-bold">
                    ${property.price_per_night}
                  </span>
                  <span className="text-sm text-slate-500"> / night</span>
                  {property.total_price && (
                    <div className="text-sm text-slate-500">
                      ${property.total_price} total
                    </div>
                  )}
                </div>

                <Link href={`/properties/${property.id}`}>
                  <Button>
                    View Details
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Grid view
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
      <CardContent className="p-0">
        {/* Image Section */}
        <div className="relative h-48 group">
          <div
            className="w-full h-full bg-cover bg-center"
            style={{
              backgroundImage: `url(${propertyImages[currentImageIndex]})`,
            }}
          />

          {propertyImages.length > 1 && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={prevImage}
                className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={nextImage}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>

              <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex gap-1">
                {propertyImages.map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      "w-1.5 h-1.5 rounded-full transition-colors",
                      index === currentImageIndex ? "bg-white" : "bg-white/50"
                    )}
                  />
                ))}
              </div>
            </>
          )}

          <div className="absolute top-3 right-3">
            <FavoritesButton propertyId={property.id} />
          </div>
        </div>

        {/* Content Section */}
        <div className="p-4">
          <div className="flex justify-between items-start mb-2">
            <Link href={`/properties/${property.id}`}>
              <h3 className="font-semibold hover:text-primary transition-colors line-clamp-1">
                {property.title}
              </h3>
            </Link>

            {property.average_rating && (
              <div className="flex items-center gap-1 ml-2">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-medium">
                  {property.average_rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 text-slate-600 mb-2">
            <MapPin className="h-4 w-4" />
            <span className="text-sm">
              {property.city}, {property.state}
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600 mb-3">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{property.max_guests}</span>
            </div>
            <div className="flex items-center gap-1">
              <Bed className="h-4 w-4" />
              <span>{property.bedrooms}</span>
            </div>
            <div className="flex items-center gap-1">
              <Bath className="h-4 w-4" />
              <span>{property.bathrooms}</span>
            </div>
          </div>

          {topAmenities.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {topAmenities.slice(0, 2).map((amenity, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {amenity}
                </Badge>
              ))}
              {amenities && amenities.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{amenities.length - 2}
                </Badge>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <span className="font-bold">${property.price_per_night}</span>
              <span className="text-sm text-slate-500"> / night</span>
              {property.total_price && (
                <div className="text-xs text-slate-500">
                  ${property.total_price} total
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function SearchResults({
  properties,
  filters,
  onFiltersChange,
  loading = false,
  hasMore = false,
  onLoadMore,
  totalCount = 0,
  className,
}: SearchResultsProps) {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );

  const handlePropertySelect = (property: Property) => {
    setSelectedProperty(property);
  };

  if (filters.viewType === "map") {
    return (
      <div className={cn("space-y-4", className)}>
        <MapSearch
          properties={properties}
          filters={filters}
          onFiltersChange={onFiltersChange}
          onPropertySelect={handlePropertySelect}
          loading={loading}
          className="h-[600px]"
        />

        {selectedProperty && (
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Selected Property</h3>
              <PropertyCard property={selectedProperty} viewType="list" />
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  if (loading && properties.length === 0) {
    return (
      <div className={cn("space-y-4", className)}>
        {/* Loading Skeleton */}
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="overflow-hidden">
            <CardContent className="p-0">
              <div
                className={cn(
                  "animate-pulse",
                  filters.viewType === "list" ? "flex flex-col md:flex-row" : ""
                )}
              >
                <div
                  className={cn(
                    "bg-slate-200",
                    filters.viewType === "list"
                      ? "md:w-80 h-48 md:h-auto"
                      : "h-48"
                  )}
                />
                <div className="p-4 space-y-3 flex-1">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (properties.length === 0 && !loading) {
    return (
      <div className={cn("text-center py-12", className)}>
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <MapPin className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No properties found
          </h3>
          <p className="text-slate-500 mb-6">
            Try adjusting your search criteria or filters to find more
            properties.
          </p>
          <Button
            variant="outline"
            onClick={() =>
              onFiltersChange({
                location: "",
                guests: 1,
                adults: 1,
                children: 0,
                infants: 0,
                pets: 0,
                priceType: "per_night",
                sortBy: "relevance",
                viewType: filters.viewType || "grid",
              })
            }
          >
            Clear all filters
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {totalCount > 0 ? (
            <>
              Showing {properties.length} of {totalCount} properties
            </>
          ) : (
            <>
              {properties.length}{" "}
              {properties.length === 1 ? "property" : "properties"} found
            </>
          )}
        </p>
      </div>

      {/* Property Grid/List */}
      <div
        className={cn(
          filters.viewType === "list"
            ? "space-y-4"
            : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        )}
      >
        {properties.map((property) => (
          <PropertyCard
            key={property.id}
            property={property}
            viewType={
              filters.viewType === "map" ? "grid" : filters.viewType || "grid"
            }
          />
        ))}
      </div>

      {/* Load More */}
      {hasMore && onLoadMore && (
        <div className="text-center pt-8">
          <Button
            onClick={onLoadMore}
            disabled={loading}
            variant="outline"
            size="lg"
          >
            {loading ? "Loading..." : "Load More Properties"}
          </Button>
        </div>
      )}

      {/* Loading More Indicator */}
      {loading && properties.length > 0 && (
        <div className="text-center py-4">
          <div className="inline-flex items-center gap-2 text-sm text-slate-500">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            Loading more properties...
          </div>
        </div>
      )}
    </div>
  );
}
