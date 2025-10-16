"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Wifi,
  Car,
  Utensils,
  Tv,
  Wind,
  Waves,
  Coffee,
  Dumbbell,
  Shield,
  Baby,
  Dog,
  Accessibility,
  Home,
  Star,
  Check,
  X,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AmenityCategory {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  amenities: Amenity[];
}

interface Amenity {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
  premium?: boolean;
  available?: boolean;
}

interface PropertyAmenitiesProps {
  amenities: string[];
  showCategories?: boolean;
  showDescriptions?: boolean;
  compact?: boolean;
  className?: string;
}

const AMENITY_CATEGORIES: AmenityCategory[] = [
  {
    id: "essentials",
    name: "Essentials",
    icon: Home,
    amenities: [
      {
        id: "wifi",
        name: "WiFi",
        icon: Wifi,
        description: "High-speed internet access",
      },
      {
        id: "kitchen",
        name: "Kitchen",
        icon: Utensils,
        description: "Full kitchen with appliances",
      },
      {
        id: "tv",
        name: "TV",
        icon: Tv,
        description: "Smart TV with streaming services",
      },
      {
        id: "air_conditioning",
        name: "Air conditioning",
        icon: Wind,
        description: "Climate control",
      },
      {
        id: "heating",
        name: "Heating",
        icon: Wind,
        description: "Central heating system",
      },
      {
        id: "coffee_maker",
        name: "Coffee maker",
        icon: Coffee,
        description: "Fresh coffee every morning",
      },
    ],
  },
  {
    id: "features",
    name: "Features",
    icon: Star,
    amenities: [
      {
        id: "pool",
        name: "Pool",
        icon: Waves,
        description: "Private or shared swimming pool",
        premium: true,
      },
      {
        id: "hot_tub",
        name: "Hot tub",
        icon: Waves,
        description: "Relaxing hot tub/jacuzzi",
        premium: true,
      },
      {
        id: "gym",
        name: "Gym",
        icon: Dumbbell,
        description: "Fitness equipment available",
        premium: true,
      },
      {
        id: "parking",
        name: "Free parking",
        icon: Car,
        description: "On-site parking included",
      },
      {
        id: "balcony",
        name: "Balcony",
        icon: Home,
        description: "Private outdoor space",
      },
      {
        id: "garden",
        name: "Garden",
        icon: Home,
        description: "Beautiful garden area",
      },
    ],
  },
  {
    id: "safety",
    name: "Safety & Security",
    icon: Shield,
    amenities: [
      {
        id: "smoke_detector",
        name: "Smoke detector",
        icon: Shield,
        description: "Safety monitoring",
      },
      {
        id: "carbon_monoxide_detector",
        name: "Carbon monoxide detector",
        icon: Shield,
        description: "Gas safety monitoring",
      },
      {
        id: "fire_extinguisher",
        name: "Fire extinguisher",
        icon: Shield,
        description: "Emergency fire safety",
      },
      {
        id: "first_aid_kit",
        name: "First aid kit",
        icon: Shield,
        description: "Basic medical supplies",
      },
      {
        id: "security_cameras",
        name: "Security cameras",
        icon: Shield,
        description: "Exterior monitoring only",
      },
      {
        id: "lockbox",
        name: "Lockbox",
        icon: Shield,
        description: "Secure key access",
      },
    ],
  },
  {
    id: "accessibility",
    name: "Accessibility",
    icon: Accessibility,
    amenities: [
      {
        id: "wheelchair_accessible",
        name: "Wheelchair accessible",
        icon: Accessibility,
        description: "Full wheelchair access",
      },
      {
        id: "step_free_access",
        name: "Step-free access",
        icon: Accessibility,
        description: "No steps to entrance",
      },
      {
        id: "accessible_bathroom",
        name: "Accessible bathroom",
        icon: Accessibility,
        description: "ADA compliant bathroom",
      },
      {
        id: "wide_doorways",
        name: "Wide doorways",
        icon: Accessibility,
        description: "32+ inch doorways",
      },
      {
        id: "accessible_parking",
        name: "Accessible parking",
        icon: Accessibility,
        description: "Designated accessible parking",
      },
    ],
  },
  {
    id: "family",
    name: "Family Friendly",
    icon: Baby,
    amenities: [
      {
        id: "crib",
        name: "Crib",
        icon: Baby,
        description: "Baby crib available",
      },
      {
        id: "high_chair",
        name: "High chair",
        icon: Baby,
        description: "Child dining chair",
      },
      {
        id: "baby_bath",
        name: "Baby bath",
        icon: Baby,
        description: "Infant bathing tub",
      },
      {
        id: "children_books",
        name: "Children's books",
        icon: Baby,
        description: "Kids reading materials",
      },
      {
        id: "toys",
        name: "Toys",
        icon: Baby,
        description: "Children's toys available",
      },
      {
        id: "baby_safety_gates",
        name: "Baby safety gates",
        icon: Baby,
        description: "Childproofing gates",
      },
    ],
  },
  {
    id: "pets",
    name: "Pet Friendly",
    icon: Dog,
    amenities: [
      {
        id: "pets_allowed",
        name: "Pets allowed",
        icon: Dog,
        description: "Pet-friendly property",
      },
      {
        id: "dog_bed",
        name: "Dog bed",
        icon: Dog,
        description: "Comfortable pet bedding",
      },
      {
        id: "pet_bowls",
        name: "Pet bowls",
        icon: Dog,
        description: "Food and water bowls",
      },
      {
        id: "fenced_yard",
        name: "Fenced yard",
        icon: Dog,
        description: "Secure outdoor area for pets",
      },
      {
        id: "pet_treats",
        name: "Pet treats",
        icon: Dog,
        description: "Welcome treats for pets",
      },
    ],
  },
];

export function PropertyAmenities({
  amenities,
  showCategories = true,
  showDescriptions = false,
  compact = false,
  className,
}: PropertyAmenitiesProps) {
  const [expandedCategories, setExpandedCategories] = useState<string[]>([
    "essentials",
  ]);
  const [showAll, setShowAll] = useState(false);

  // Create a map of available amenities
  const availableAmenities = new Set(amenities);

  // Get all amenities with availability status
  const getAllAmenities = () => {
    const allAmenities: (Amenity & {
      categoryName: string;
      available: boolean;
    })[] = [];

    AMENITY_CATEGORIES.forEach((category) => {
      category.amenities.forEach((amenity) => {
        allAmenities.push({
          ...amenity,
          categoryName: category.name,
          available: availableAmenities.has(amenity.id),
        });
      });
    });

    return allAmenities;
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const getAvailableAmenitiesInCategory = (category: AmenityCategory) => {
    return category.amenities.filter((amenity) =>
      availableAmenities.has(amenity.id)
    );
  };

  const getTotalAvailableAmenities = () => {
    return AMENITY_CATEGORIES.reduce((total, category) => {
      return total + getAvailableAmenitiesInCategory(category).length;
    }, 0);
  };

  const renderAmenityItem = (
    amenity: Amenity & { available: boolean },
    showCategory = false
  ) => {
    const IconComponent = amenity.icon;

    return (
      <div
        key={amenity.id}
        className={cn(
          "flex items-center gap-3 p-3 rounded-lg transition-colors",
          amenity.available
            ? "bg-green-50 border border-green-200"
            : "bg-slate-50 border border-slate-200 opacity-60"
        )}
      >
        <div
          className={cn(
            "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
            amenity.available
              ? "bg-green-100 text-green-600"
              : "bg-slate-100 text-slate-400"
          )}
        >
          {amenity.available ? (
            <IconComponent className="w-4 h-4" />
          ) : (
            <X className="w-4 h-4" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "font-medium text-sm",
                amenity.available ? "text-slate-900" : "text-slate-500"
              )}
            >
              {amenity.name}
            </span>
            {amenity.premium && (
              <Badge
                variant="secondary"
                className="text-xs bg-purple-100 text-purple-700"
              >
                Premium
              </Badge>
            )}
            {showCategory && (
              <Badge variant="outline" className="text-xs">
                {(amenity as { categoryName?: string }).categoryName}
              </Badge>
            )}
          </div>
          {showDescriptions && amenity.description && (
            <p className="text-xs text-slate-600 mt-1">{amenity.description}</p>
          )}
        </div>

        {amenity.available && (
          <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
        )}
      </div>
    );
  };

  if (compact) {
    const availableAmenitiesList = getAllAmenities().filter((a) => a.available);
    const displayAmenities = showAll
      ? availableAmenitiesList
      : availableAmenitiesList.slice(0, 6);

    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-lg">Amenities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {displayAmenities.map((amenity) => {
              const IconComponent = amenity.icon;
              return (
                <div
                  key={amenity.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <IconComponent className="w-4 h-4 text-slate-600" />
                  <span>{amenity.name}</span>
                </div>
              );
            })}
          </div>

          {availableAmenitiesList.length > 6 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAll(!showAll)}
              className="mt-3 w-full"
            >
              {showAll ? (
                <>
                  <ChevronUp className="w-4 h-4 mr-2" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Show all {availableAmenitiesList.length} amenities
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!showCategories) {
    const allAmenities = getAllAmenities();
    const availableAmenitiesList = allAmenities.filter((a) => a.available);

    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            Amenities ({availableAmenitiesList.length} available)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="available" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="available">
                Available ({availableAmenitiesList.length})
              </TabsTrigger>
              <TabsTrigger value="all">All ({allAmenities.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="available" className="space-y-3 mt-4">
              {availableAmenitiesList.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Info className="w-8 h-8 mx-auto mb-2" />
                  <p>No amenities listed for this property</p>
                </div>
              ) : (
                availableAmenitiesList.map((amenity) =>
                  renderAmenityItem(amenity, true)
                )
              )}
            </TabsContent>

            <TabsContent value="all" className="space-y-3 mt-4">
              {allAmenities.map((amenity) => renderAmenityItem(amenity, true))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>
          Amenities ({getTotalAvailableAmenities()} available)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {AMENITY_CATEGORIES.map((category) => {
          const availableInCategory = getAvailableAmenitiesInCategory(category);
          const isExpanded = expandedCategories.includes(category.id);
          const CategoryIcon = category.icon;

          if (availableInCategory.length === 0) {
            return null;
          }

          return (
            <div key={category.id} className="space-y-3">
              <Button
                variant="ghost"
                onClick={() => toggleCategory(category.id)}
                className="w-full justify-between p-3 h-auto"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                    <CategoryIcon className="w-4 h-4 text-slate-600" />
                  </div>
                  <div className="text-left">
                    <div className="font-medium">{category.name}</div>
                    <div className="text-sm text-slate-500">
                      {availableInCategory.length} available
                    </div>
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </Button>

              {isExpanded && (
                <div className="space-y-2 pl-4">
                  {category.amenities.map((amenity) =>
                    renderAmenityItem({
                      ...amenity,
                      available: availableAmenities.has(amenity.id),
                    })
                  )}
                </div>
              )}

              {category.id !==
                AMENITY_CATEGORIES[AMENITY_CATEGORIES.length - 1].id && (
                <Separator />
              )}
            </div>
          );
        })}

        {getTotalAvailableAmenities() === 0 && (
          <div className="text-center py-8 text-slate-500">
            <Info className="w-8 h-8 mx-auto mb-2" />
            <p>No amenities listed for this property</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
