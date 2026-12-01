// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Property } from "@/types";
import { SearchFilters, MapBounds, PropertyMarker } from "@/types/search";

interface MapSearchProps {
  properties: Property[];
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onPropertySelect?: (property: Property) => void;
  loading?: boolean;
  className?: string;
}

interface MapState {
  center: { lat: number; lng: number };
  zoom: number;
  bounds: MapBounds | null;
}

// Mock map implementation - in a real app, you'd use Google Maps, Mapbox, or Leaflet
export function MapSearch({
  properties,
  filters,
  onFiltersChange,
  onPropertySelect,
  loading = false,
  className,
}: MapSearchProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapState, setMapState] = useState<MapState>({
    center: { lat: 37.7749, lng: -122.4194 }, // San Francisco default
    zoom: 12,
    bounds: null,
  });
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [hoveredProperty, setHoveredProperty] = useState<string | null>(null);

  // Generate property markers from properties
  const propertyMarkers: PropertyMarker[] = properties
    .filter((p) => p.latitude && p.longitude)
    .map((property) => ({
      id: property.id,
      latitude: property.latitude!,
      longitude: property.longitude!,
      price: property.price_per_night,
      title: property.title,
      image:
        property.images?.[0] ||
        "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800",
      rating: property.average_rating || undefined,
      isAvailable: true, // Would be calculated based on filters
    }));

  // Update map bounds when properties change
  useEffect(() => {
    if (propertyMarkers.length > 0) {
      const bounds = calculateBounds(propertyMarkers);
      setMapState((prev) => ({ ...prev, bounds }));

      // Update filters with new bounds for search
      onFiltersChange({
        ...filters,
        bounds,
      });
    }
  }, [propertyMarkers.length]); // Only depend on length to avoid infinite loops

  const calculateBounds = (markers: PropertyMarker[]): MapBounds => {
    if (markers.length === 0) {
      return {
        north: mapState.center.lat + 0.1,
        south: mapState.center.lat - 0.1,
        east: mapState.center.lng + 0.1,
        west: mapState.center.lng - 0.1,
      };
    }

    const lats = markers.map((m) => m.latitude);
    const lngs = markers.map((m) => m.longitude);

    return {
      north: Math.max(...lats),
      south: Math.min(...lats),
      east: Math.max(...lngs),
      west: Math.min(...lngs),
    };
  };

  const handleMarkerClick = (markerId: string) => {
    setSelectedProperty(markerId);
    const property = properties.find((p) => p.id === markerId);
    if (property && onPropertySelect) {
      onPropertySelect(property);
    }
  };

  const handleMapMove = useCallback(
    (newCenter: { lat: number; lng: number }, newZoom: number) => {
      setMapState((prev) => ({
        ...prev,
        center: newCenter,
        zoom: newZoom,
      }));

      // Calculate new bounds and update search
      const latRange = 0.1 / newZoom;
      const lngRange = 0.1 / newZoom;

      const newBounds: MapBounds = {
        north: newCenter.lat + latRange,
        south: newCenter.lat - latRange,
        east: newCenter.lng + lngRange,
        west: newCenter.lng - lngRange,
      };

      onFiltersChange({
        ...filters,
        bounds: newBounds,
        latitude: newCenter.lat,
        longitude: newCenter.lng,
      });
    },
    [filters, onFiltersChange]
  );

  const zoomIn = () => {
    const newZoom = Math.min(mapState.zoom + 1, 18);
    handleMapMove(mapState.center, newZoom);
  };

  const zoomOut = () => {
    const newZoom = Math.max(mapState.zoom - 1, 3);
    handleMapMove(mapState.center, newZoom);
  };

  const resetView = () => {
    if (propertyMarkers.length > 0) {
      const bounds = calculateBounds(propertyMarkers);
      const center = {
        lat: (bounds.north + bounds.south) / 2,
        lng: (bounds.east + bounds.west) / 2,
      };
      handleMapMove(center, 12);
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const searchThisArea = () => {
    // Trigger a new search with current map bounds
    const bounds = mapState.bounds;
    if (bounds) {
      onFiltersChange({
        ...filters,
        bounds,
        latitude: mapState.center.lat,
        longitude: mapState.center.lng,
      });
    }
  };

  return (
    <div
      className={cn(
        "relative bg-slate-100 rounded-lg overflow-hidden",
        isFullscreen ? "fixed inset-0 z-50" : "h-96",
        className
      )}
    >
      {/* Map Container - Mock Implementation */}
      <div
        ref={mapRef}
        className="w-full h-full relative bg-gradient-to-br from-blue-100 to-green-100"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 20%, rgba(59, 130, 246, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 80%, rgba(34, 197, 94, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 40% 60%, rgba(168, 85, 247, 0.05) 0%, transparent 50%)
          `,
        }}
      >
        {/* Mock Map Grid */}
        <div className="absolute inset-0 opacity-10">
          <div className="grid grid-cols-8 grid-rows-6 h-full w-full">
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={i} className="border border-slate-300"></div>
            ))}
          </div>
        </div>

        {/* Property Markers */}
        {propertyMarkers.map((marker) => (
          <div
            key={marker.id}
            role="button"
            tabIndex={0}
            aria-label={`${marker.title}, $${marker.price} per night`}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleMarkerClick(marker.id);
              }
            }}
            className={cn(
              "absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200",
              selectedProperty === marker.id ? "z-20 scale-110" : "z-10",
              hoveredProperty === marker.id ? "scale-105" : ""
            )}
            style={{
              left: `${
                ((marker.longitude - (mapState.bounds?.west || -122.5)) /
                  ((mapState.bounds?.east || -122.3) -
                    (mapState.bounds?.west || -122.5))) *
                100
              }%`,
              top: `${
                (1 -
                  (marker.latitude - (mapState.bounds?.south || 37.7)) /
                    ((mapState.bounds?.north || 37.8) -
                      (mapState.bounds?.south || 37.7))) *
                100
              }%`,
            }}
            onClick={() => handleMarkerClick(marker.id)}
            onMouseEnter={() => setHoveredProperty(marker.id)}
            onMouseLeave={() => setHoveredProperty(null)}
          >
            <div
              className={cn(
                "px-3 py-1 rounded-full text-sm font-semibold shadow-lg transition-colors",
                selectedProperty === marker.id || hoveredProperty === marker.id
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-900 border border-slate-200"
              )}
            >
              ${marker.price}
            </div>
            {marker.rating && marker.rating >= 4.5 && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full border border-white"></div>
            )}
          </div>
        ))}

        {/* Map Controls */}
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <div className="bg-white rounded-lg shadow-lg p-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={zoomIn}
              className="w-8 h-8 p-0"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={zoomOut}
              className="w-8 h-8 p-0"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={resetView}
            className="bg-white shadow-lg"
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Reset
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="bg-white shadow-lg"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Search This Area Button */}
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2">
          <Button
            onClick={searchThisArea}
            disabled={loading}
            className="bg-white text-slate-900 hover:bg-slate-50 shadow-lg"
          >
            <Search className="h-4 w-4 mr-2" />
            {loading ? "Searching..." : "Search this area"}
          </Button>
        </div>

        {/* Property Count */}
        <div className="absolute bottom-4 left-4">
          <Badge variant="secondary" className="bg-white/90 text-slate-900">
            {propertyMarkers.length}{" "}
            {propertyMarkers.length === 1 ? "property" : "properties"}
          </Badge>
        </div>

        {/* Filters Toggle */}
        <div className="absolute bottom-4 right-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="bg-white shadow-lg"
          >
            <Filter className="h-4 w-4 mr-1" />
            Filters
          </Button>
        </div>
      </div>

      {/* Selected Property Info */}
      {selectedProperty && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-30">
          <Card className="w-80 shadow-xl">
            <CardContent className="p-4">
              {(() => {
                const property = properties.find(
                  (p) => p.id === selectedProperty
                );
                if (!property) {
                  return null;
                }

                const images = property.images as string[];
                const mainImage =
                  images && images.length > 0
                    ? images[0]
                    : "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=400";

                return (
                  <div className="flex gap-3">
                    <div
                      className="w-20 h-20 bg-cover bg-center rounded-lg flex-shrink-0"
                      style={{ backgroundImage: `url(${mainImage})` }}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm line-clamp-1 mb-1">
                        {property.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 mb-2">
                        {property.city}, {property.state}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">
                          ${property.price_per_night}/night
                        </span>
                        <Button
                          size="sm"
                          onClick={() => onPropertySelect?.(property)}
                        >
                          View
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-40">
          <div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
            <span className="text-sm font-medium">Searching properties...</span>
          </div>
        </div>
      )}
    </div>
  );
}
