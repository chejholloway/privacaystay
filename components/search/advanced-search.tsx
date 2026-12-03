"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Search,
  MapPin,
  Calendar as CalendarIcon,
  Users,
  Filter,
  X,
  Star,
  Zap,
  Map,
  List,
  SlidersHorizontal,
} from "lucide-react";
import { format } from "date-fns";
import { useRovingTabindex } from "@/hooks/use-roving-tabindex";
import { cn } from "@/lib/utils";
import {
  SearchFilters,
  PropertyType,
  PROPERTY_TYPES,
  AMENITY_CATEGORIES,
  SORT_OPTIONS,
  PRICE_RANGES,
} from "@/types/search";
// Inline debounce hook to avoid import issues
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface AdvancedSearchProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onSearch: () => void;
  loading?: boolean;
  resultCount?: number;
  className?: string;
}

interface DateRange {
  from?: Date | undefined;
  to?: Date | undefined;
}

export function AdvancedSearch({
  filters,
  onFiltersChange,
  onSearch,
  loading = false,
  resultCount = 0,
  className,
}: AdvancedSearchProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: filters.checkIn ? new Date(filters.checkIn) : undefined,
    to: filters.checkOut ? new Date(filters.checkOut) : undefined,
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGuestPicker, setShowGuestPicker] = useState(false);
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const viewToggleRef = useRef<HTMLDivElement>(null);

  // Roving tabindex for the grid/list/map view toggle (toolbar pattern)
  useRovingTabindex(viewToggleRef, {
    selector: "button",
    orientation: "horizontal",
  });

  // Debounce location search
  const debouncedLocation = useDebounce(filters.location || "", 300);

  // Update active filters count
  useEffect(() => {
    const active: string[] = [];

    if (filters.propertyTypes && filters.propertyTypes.length > 0) {
      active.push("propertyTypes");
    }
    if (filters.minPrice || filters.maxPrice) {
      active.push("price");
    }
    if (filters.bedrooms) {
      active.push("bedrooms");
    }
    if (filters.bathrooms) {
      active.push("bathrooms");
    }
    if (filters.essentials && filters.essentials.length > 0) {
      active.push("amenities");
    }
    if (filters.instantBook) {
      active.push("instantBook");
    }
    if (filters.superhost) {
      active.push("superhost");
    }
    if (filters.checkIn && filters.checkOut) {
      active.push("dates");
    }

    setActiveFilters(active);
  }, [filters]);

  // Load location suggestions
  useEffect(() => {
    if (debouncedLocation && debouncedLocation.length >= 2) {
      loadLocationSuggestions(debouncedLocation);
    } else {
      setLocationSuggestions([]);
    }
  }, [debouncedLocation]);

  const loadLocationSuggestions = async (query: string) => {
    try {
      // Mock location suggestions - in real app, this would call a geocoding API
      const mockSuggestions = [
        `${query}, California, USA`,
        `${query}, New York, USA`,
        `${query}, Florida, USA`,
        `${query}, Texas, USA`,
        `${query}, Colorado, USA`,
      ].filter((suggestion) =>
        suggestion.toLowerCase().includes(query.toLowerCase())
      );

      setLocationSuggestions(mockSuggestions.slice(0, 5));
    } catch (_error) {
      // Error: "Error loading location suggestions:", error
    }
  };

  const handleLocationChange = (value: string) => {
    onFiltersChange({ ...filters, location: value });
    if (value.length >= 2) {
      setShowLocationSuggestions(true);
    } else {
      setShowLocationSuggestions(false);
    }
  };

  const handleLocationSelect = (location: string) => {
    onFiltersChange({ ...filters, location });
    setShowLocationSuggestions(false);
  };

  const handleDateRangeChange = (range: DateRange) => {
    setDateRange(range);
    onFiltersChange({
      ...filters,
      checkIn: range.from ? format(range.from, "yyyy-MM-dd") : undefined,
      checkOut: range.to ? format(range.to, "yyyy-MM-dd") : undefined,
    });
  };

  const handleGuestChange = (
    type: "adults" | "children" | "infants" | "pets",
    value: number
  ) => {
    const newFilters = { ...filters, [type]: value };
    newFilters.guests = (newFilters.adults || 0) + (newFilters.children || 0);
    onFiltersChange(newFilters);
  };

  const handlePriceRangeChange = (values: number[]) => {
    onFiltersChange({
      ...filters,
      minPrice: values[0],
      maxPrice: values[1],
    });
  };

  const handlePropertyTypeToggle = (type: PropertyType) => {
    const currentTypes = filters.propertyTypes || [];
    const newTypes = currentTypes.includes(type)
      ? currentTypes.filter((t) => t !== type)
      : [...currentTypes, type];

    onFiltersChange({ ...filters, propertyTypes: newTypes });
  };

  const handleAmenityToggle = (amenityId: string) => {
    const currentAmenities = filters.essentials || [];
    const newAmenities = currentAmenities.includes(amenityId)
      ? currentAmenities.filter((a) => a !== amenityId)
      : [...currentAmenities, amenityId];

    onFiltersChange({ ...filters, essentials: newAmenities });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      location: "",
      guests: 1,
      adults: 1,
      children: 0,
      infants: 0,
      pets: 0,
      priceType: "per_night",
      sortBy: "relevance",
      viewType: "grid",
    });
    setDateRange({});
  };

  const clearFilter = (filterType: string) => {
    const newFilters = { ...filters };

    switch (filterType) {
      case "propertyTypes":
        newFilters.propertyTypes = [];
        break;
      case "price":
        delete newFilters.minPrice;
        delete newFilters.maxPrice;
        break;
      case "bedrooms":
        delete newFilters.bedrooms;
        break;
      case "bathrooms":
        delete newFilters.bathrooms;
        break;
      case "amenities":
        newFilters.essentials = [];
        break;
      case "instantBook":
        newFilters.instantBook = false;
        break;
      case "superhost":
        newFilters.superhost = false;
        break;
      case "dates":
        delete newFilters.checkIn;
        delete newFilters.checkOut;
        setDateRange({});
        break;
    }

    onFiltersChange(newFilters);
  };

  const formatDateRange = () => {
    if (dateRange.from && dateRange.to) {
      return `${format(dateRange.from, "MMM d")} - ${format(
        dateRange.to,
        "MMM d"
      )}`;
    }
    if (dateRange.from) {
      return `${format(dateRange.from, "MMM d")} - Add checkout`;
    }
    return "Add dates";
  };

  const formatGuestCount = () => {
    const total = (filters.adults || 1) + (filters.children || 0);
    const parts = [];

    if (total === 1) {
      parts.push("1 guest");
    } else {
      parts.push(`${total} guests`);
    }

    if (filters.infants && filters.infants > 0) {
      parts.push(`${filters.infants} infant${filters.infants > 1 ? "s" : ""}`);
    }

    if (filters.pets && filters.pets > 0) {
      parts.push(`${filters.pets} pet${filters.pets > 1 ? "s" : ""}`);
    }

    return parts.join(", ");
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Main Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Location Search */}
            <div className="flex-1 relative">
              <Label htmlFor="location" className="sr-only">
                Location
              </Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="location"
                  placeholder="Where are you going?"
                  value={filters.location || ""}
                  onChange={(e) => handleLocationChange(e.target.value)}
                  className="pl-10"
                />
                {showLocationSuggestions && locationSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-md shadow-lg">
                    {locationSuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        onClick={() => handleLocationSelect(suggestion)}
                        className="w-full px-4 py-2 text-left hover:bg-slate-50 first:rounded-t-md last:rounded-b-md"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-slate-400" />
                          <span>{suggestion}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Date Picker */}
            <Popover open={showDatePicker} onOpenChange={setShowDatePicker}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="justify-start text-left font-normal min-w-[200px]"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formatDateRange()}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange.from}
                  selected={
                    dateRange.from && dateRange.to
                      ? { from: dateRange.from, to: dateRange.to }
                      : undefined
                  }
                  onSelect={(range) => handleDateRangeChange(range || {})}
                  numberOfMonths={2}
                  disabled={(date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>

            {/* Guest Picker */}
            <Popover open={showGuestPicker} onOpenChange={setShowGuestPicker}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="justify-start text-left font-normal min-w-[150px]"
                >
                  <Users className="mr-2 h-4 w-4" />
                  {formatGuestCount()}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="start">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Adults</div>
                      <div className="text-sm text-slate-500">
                        Ages 13 or above
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange(
                            "adults",
                            Math.max(1, (filters.adults || 1) - 1)
                          )
                        }
                        disabled={(filters.adults || 1) <= 1}
                      >
                        -
                      </Button>
                      <span className="w-8 text-center">
                        {filters.adults || 1}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange("adults", (filters.adults || 1) + 1)
                        }
                        disabled={(filters.adults || 1) >= 16}
                      >
                        +
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Children</div>
                      <div className="text-sm text-slate-500">Ages 2-12</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange(
                            "children",
                            Math.max(0, (filters.children || 0) - 1)
                          )
                        }
                        disabled={(filters.children || 0) <= 0}
                      >
                        -
                      </Button>
                      <span className="w-8 text-center">
                        {filters.children || 0}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange(
                            "children",
                            (filters.children || 0) + 1
                          )
                        }
                        disabled={(filters.children || 0) >= 5}
                      >
                        +
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Infants</div>
                      <div className="text-sm text-slate-500">Under 2</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange(
                            "infants",
                            Math.max(0, (filters.infants || 0) - 1)
                          )
                        }
                        disabled={(filters.infants || 0) <= 0}
                      >
                        -
                      </Button>
                      <span className="w-8 text-center">
                        {filters.infants || 0}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange(
                            "infants",
                            (filters.infants || 0) + 1
                          )
                        }
                        disabled={(filters.infants || 0) >= 5}
                      >
                        +
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Pets</div>
                      <div className="text-sm text-slate-500">
                        Bringing a service animal?
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange(
                            "pets",
                            Math.max(0, (filters.pets || 0) - 1)
                          )
                        }
                        disabled={(filters.pets || 0) <= 0}
                      >
                        -
                      </Button>
                      <span className="w-8 text-center">
                        {filters.pets || 0}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleGuestChange("pets", (filters.pets || 0) + 1)
                        }
                        disabled={(filters.pets || 0) >= 5}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Search Button */}
            <Button
              onClick={onSearch}
              disabled={loading}
              className="min-w-[100px]"
            >
              <Search className="mr-2 h-4 w-4" />
              {loading ? "Searching..." : "Search"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Filters & Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {activeFilters.map((filterType) => (
            <Badge
              key={filterType}
              variant="secondary"
              className="flex items-center gap-1 cursor-pointer hover:bg-slate-200"
              onClick={() => clearFilter(filterType)}
            >
              <span className="capitalize">{filterType}</span>
              <X className="h-3 w-3" />
            </Badge>
          ))}

          {activeFilters.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="text-slate-500 hover:text-slate-700"
            >
              Clear all
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500">
            {resultCount} {resultCount === 1 ? "property" : "properties"}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilters.length > 0 && (
              <Badge variant="default" className="ml-1 h-5 w-5 p-0 text-xs">
                {activeFilters.length}
              </Badge>
            )}
          </Button>

          <Select
            value={filters.sortBy || "relevance"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                sortBy: value as SearchFilters["sortBy"],
              })
            }
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value || "relevance"}
                  value={option.value || "relevance"}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div
            ref={viewToggleRef}
            role="group"
            aria-label="Results view"
            className="flex items-center border rounded-md"
          >
            <Button
              variant={filters.viewType === "grid" ? "default" : "ghost"}
              size="sm"
              onClick={() => onFiltersChange({ ...filters, viewType: "grid" })}
              className="rounded-r-none"
              aria-label="Grid view"
              aria-pressed={filters.viewType === "grid"}
            >
              <div className="grid grid-cols-2 gap-0.5 w-4 h-4">
                <div className="bg-current w-1.5 h-1.5 rounded-sm"></div>
                <div className="bg-current w-1.5 h-1.5 rounded-sm"></div>
                <div className="bg-current w-1.5 h-1.5 rounded-sm"></div>
                <div className="bg-current w-1.5 h-1.5 rounded-sm"></div>
              </div>
            </Button>
            <Button
              variant={filters.viewType === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => onFiltersChange({ ...filters, viewType: "list" })}
              className="rounded-l-none border-l"
              aria-label="List view"
              aria-pressed={filters.viewType === "list"}
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={filters.viewType === "map" ? "default" : "ghost"}
              size="sm"
              onClick={() => onFiltersChange({ ...filters, viewType: "map" })}
              className="rounded-l-none border-l"
              aria-label="Map view"
              aria-pressed={filters.viewType === "map"}
            >
              <Map className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Advanced Filters Panel */}
      {showAdvanced && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Advanced Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="basics" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basics">Basics</TabsTrigger>
                <TabsTrigger value="property">Property</TabsTrigger>
                <TabsTrigger value="amenities">Amenities</TabsTrigger>
                <TabsTrigger value="host">Host</TabsTrigger>
              </TabsList>

              <TabsContent value="basics" className="space-y-6 mt-6">
                {/* Price Range */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Price Range</Label>
                  <div className="px-3">
                    <Slider
                      value={[filters.minPrice || 0, filters.maxPrice || 1000]}
                      onValueChange={handlePriceRangeChange}
                      max={1000}
                      min={0}
                      step={10}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-slate-500 mt-2">
                      <span>${filters.minPrice || 0}</span>
                      <span>${filters.maxPrice || 1000}+</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PRICE_RANGES.map((range) => (
                      <Button
                        key={range.label}
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          onFiltersChange({
                            ...filters,
                            minPrice: range.min,
                            maxPrice:
                              range.max === 9999 ? undefined : range.max,
                          })
                        }
                        className={cn(
                          filters.minPrice === range.min &&
                            (filters.maxPrice === range.max ||
                              (range.max === 9999 && !filters.maxPrice))
                            ? "bg-primary text-primary-foreground"
                            : ""
                        )}
                      >
                        {range.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Rooms & Beds */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label className="text-base font-medium">Bedrooms</Label>
                    <div className="flex flex-wrap gap-2">
                      {[0, 1, 2, 3, 4, 5].map((num) => (
                        <Button
                          key={num}
                          variant={
                            filters.bedrooms === num ? "default" : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            onFiltersChange({
                              ...filters,
                              bedrooms:
                                filters.bedrooms === num ? undefined : num,
                            })
                          }
                        >
                          {num === 0 ? "Any" : num === 5 ? "5+" : num}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-base font-medium">Bathrooms</Label>
                    <div className="flex flex-wrap gap-2">
                      {[0, 1, 2, 3, 4, 5].map((num) => (
                        <Button
                          key={num}
                          variant={
                            filters.bathrooms === num ? "default" : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            onFiltersChange({
                              ...filters,
                              bathrooms:
                                filters.bathrooms === num ? undefined : num,
                            })
                          }
                        >
                          {num === 0 ? "Any" : num === 5 ? "5+" : num}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="property" className="space-y-6 mt-6">
                {/* Property Types */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Property Type</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {PROPERTY_TYPES.map((type) => (
                      <Button
                        key={type.value}
                        variant={
                          (filters.propertyTypes || []).includes(type.value)
                            ? "default"
                            : "outline"
                        }
                        onClick={() => handlePropertyTypeToggle(type.value)}
                        className="justify-start h-auto p-3"
                      >
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-lg">{type.icon}</span>
                          <span className="text-xs">{type.label}</span>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="amenities" className="space-y-6 mt-6">
                {/* Amenities */}
                {AMENITY_CATEGORIES.map((category) => (
                  <div key={category.id} className="space-y-3">
                    <Label className="text-base font-medium flex items-center gap-2">
                      <span className="text-lg">{category.icon}</span>
                      {category.name}
                    </Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {category.amenities
                        .filter((a) => a.popular)
                        .map((amenity) => (
                          <Button
                            key={amenity.id}
                            variant={
                              (filters.essentials || []).includes(amenity.id)
                                ? "default"
                                : "outline"
                            }
                            size="sm"
                            onClick={() => handleAmenityToggle(amenity.id)}
                            className="justify-start text-xs"
                          >
                            <span className="mr-2">{amenity.icon}</span>
                            {amenity.name}
                          </Button>
                        ))}
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="host" className="space-y-6 mt-6">
                {/* Host Features */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Zap className="h-5 w-5 text-yellow-500" />
                      <div>
                        <div className="font-medium">Instant Book</div>
                        <div className="text-sm text-slate-500">
                          Book without waiting for host approval
                        </div>
                      </div>
                    </div>
                    <Switch
                      checked={filters.instantBook || false}
                      onCheckedChange={(checked) =>
                        onFiltersChange({ ...filters, instantBook: checked })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Star className="h-5 w-5 text-yellow-500" />
                      <div>
                        <div className="font-medium">Superhost</div>
                        <div className="text-sm text-slate-500">
                          Stay with recognized hosts
                        </div>
                      </div>
                    </div>
                    <Switch
                      checked={filters.superhost || false}
                      onCheckedChange={(checked) =>
                        onFiltersChange({ ...filters, superhost: checked })
                      }
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
