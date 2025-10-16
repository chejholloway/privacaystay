// Search-specific types and constants

// Re-export types from main types file
export type {
  Property,
  PropertyMarker,
  MapBounds,
  PriceBreakdown,
  SearchState,
  SavedSearch,
  SearchResponse,
  SearchResult,
  AvailabilityResponse,
  RecommendationsResponse,
  SearchFilters as BaseSearchFilters,
} from "./index";

// Property Type Options
export type PropertyType =
  | "apartment"
  | "house"
  | "townhouse"
  | "condo"
  | "studio"
  | "loft"
  | "cabin"
  | "villa"
  | "cottage"
  | "bungalow"
  | "room"
  | "shared_room";

// Use the SearchFilters from the main types file to avoid conflicts
import type { SearchFilters } from "./index";

// Re-export SearchFilters for backward compatibility
export type { SearchFilters };

// Default Search Filters
export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  guests: 1,
  adults: 1,
  children: 0,
  infants: 0,
  pets: 0,
  priceType: "per_night",
  sortBy: "relevance",
  viewType: "grid",
  flexibleDates: false,
  instantBook: false,
  superhost: false,
};

// Property Type Options
export const PROPERTY_TYPES: {
  value: PropertyType;
  label: string;
  icon: string;
}[] = [
  { value: "apartment", label: "Apartment", icon: "🏢" },
  { value: "house", label: "House", icon: "🏠" },
  { value: "townhouse", label: "Townhouse", icon: "🏘️" },
  { value: "condo", label: "Condo", icon: "🏬" },
  { value: "studio", label: "Studio", icon: "🏠" },
  { value: "loft", label: "Loft", icon: "🏭" },
  { value: "cabin", label: "Cabin", icon: "🏕️" },
  { value: "villa", label: "Villa", icon: "🏖️" },
  { value: "cottage", label: "Cottage", icon: "🏡" },
  { value: "bungalow", label: "Bungalow", icon: "🏚️" },
  { value: "room", label: "Private Room", icon: "🚪" },
  { value: "shared_room", label: "Shared Room", icon: "🛏️" },
];

// Amenity Categories with Icons
export interface AmenityCategory {
  id: string;
  name: string;
  icon: string;
  amenities: Amenity[];
}

export interface Amenity {
  id: string;
  name: string;
  icon: string;
  category: string;
  popular: boolean;
}

export const AMENITY_CATEGORIES: AmenityCategory[] = [
  {
    id: "essentials",
    name: "Essentials",
    icon: "🏠",
    amenities: [
      {
        id: "wifi",
        name: "WiFi",
        icon: "📶",
        category: "essentials",
        popular: true,
      },
      {
        id: "kitchen",
        name: "Kitchen",
        icon: "🍳",
        category: "essentials",
        popular: true,
      },
      {
        id: "washer",
        name: "Washer",
        icon: "🧺",
        category: "essentials",
        popular: true,
      },
      {
        id: "dryer",
        name: "Dryer",
        icon: "🌀",
        category: "essentials",
        popular: false,
      },
      {
        id: "air_conditioning",
        name: "Air Conditioning",
        icon: "❄️",
        category: "essentials",
        popular: true,
      },
      {
        id: "heating",
        name: "Heating",
        icon: "🔥",
        category: "essentials",
        popular: true,
      },
      {
        id: "tv",
        name: "TV",
        icon: "📺",
        category: "essentials",
        popular: true,
      },
      {
        id: "iron",
        name: "Iron",
        icon: "👔",
        category: "essentials",
        popular: false,
      },
    ],
  },
  {
    id: "features",
    name: "Features",
    icon: "✨",
    amenities: [
      {
        id: "pool",
        name: "Pool",
        icon: "🏊",
        category: "features",
        popular: true,
      },
      {
        id: "hot_tub",
        name: "Hot Tub",
        icon: "🛁",
        category: "features",
        popular: true,
      },
      {
        id: "gym",
        name: "Gym",
        icon: "🏋️",
        category: "features",
        popular: false,
      },
      {
        id: "bbq_grill",
        name: "BBQ Grill",
        icon: "🔥",
        category: "features",
        popular: true,
      },
      {
        id: "outdoor_seating",
        name: "Outdoor Seating",
        icon: "🪑",
        category: "features",
        popular: true,
      },
      {
        id: "fireplace",
        name: "Fireplace",
        icon: "🔥",
        category: "features",
        popular: true,
      },
      {
        id: "balcony",
        name: "Balcony",
        icon: "🏢",
        category: "features",
        popular: true,
      },
      {
        id: "garden",
        name: "Garden",
        icon: "🌿",
        category: "features",
        popular: false,
      },
    ],
  },
  {
    id: "location",
    name: "Location",
    icon: "📍",
    amenities: [
      {
        id: "beachfront",
        name: "Beachfront",
        icon: "🏖️",
        category: "location",
        popular: true,
      },
      {
        id: "waterfront",
        name: "Waterfront",
        icon: "🌊",
        category: "location",
        popular: true,
      },
      {
        id: "ski_in_out",
        name: "Ski-in/Ski-out",
        icon: "⛷️",
        category: "location",
        popular: false,
      },
      {
        id: "mountain_view",
        name: "Mountain View",
        icon: "🏔️",
        category: "location",
        popular: true,
      },
      {
        id: "city_view",
        name: "City View",
        icon: "🏙️",
        category: "location",
        popular: true,
      },
      {
        id: "lake_access",
        name: "Lake Access",
        icon: "🏞️",
        category: "location",
        popular: false,
      },
    ],
  },
  {
    id: "safety",
    name: "Safety",
    icon: "🛡️",
    amenities: [
      {
        id: "smoke_detector",
        name: "Smoke Detector",
        icon: "🚨",
        category: "safety",
        popular: true,
      },
      {
        id: "carbon_monoxide_detector",
        name: "Carbon Monoxide Detector",
        icon: "⚠️",
        category: "safety",
        popular: true,
      },
      {
        id: "first_aid_kit",
        name: "First Aid Kit",
        icon: "🩹",
        category: "safety",
        popular: false,
      },
      {
        id: "fire_extinguisher",
        name: "Fire Extinguisher",
        icon: "🧯",
        category: "safety",
        popular: false,
      },
      {
        id: "security_cameras",
        name: "Security Cameras",
        icon: "📹",
        category: "safety",
        popular: false,
      },
    ],
  },
  {
    id: "accessibility",
    name: "Accessibility",
    icon: "♿",
    amenities: [
      {
        id: "step_free_access",
        name: "Step-free Access",
        icon: "🚪",
        category: "accessibility",
        popular: true,
      },
      {
        id: "wide_doorways",
        name: "Wide Doorways",
        icon: "🚪",
        category: "accessibility",
        popular: false,
      },
      {
        id: "accessible_bathroom",
        name: "Accessible Bathroom",
        icon: "🚿",
        category: "accessibility",
        popular: true,
      },
      {
        id: "elevator",
        name: "Elevator",
        icon: "🛗",
        category: "accessibility",
        popular: false,
      },
      {
        id: "accessible_parking",
        name: "Accessible Parking",
        icon: "🅿️",
        category: "accessibility",
        popular: false,
      },
    ],
  },
];

// Sort Options
export const SORT_OPTIONS: { value: SearchFilters["sortBy"]; label: string }[] =
  [
    { value: "relevance", label: "Best Match" },
    { value: "price_low", label: "Price: Low to High" },
    { value: "price_high", label: "Price: High to Low" },
    { value: "rating", label: "Highest Rated" },
    { value: "distance", label: "Distance" },
    { value: "newest", label: "Newest" },
  ];

// Response Time Options
export const RESPONSE_TIME_OPTIONS: {
  value: SearchFilters["responseTime"];
  label: string;
}[] = [
  { value: "within_hour", label: "Within an hour" },
  { value: "within_few_hours", label: "Within a few hours" },
  { value: "within_day", label: "Within a day" },
];

// Price Ranges (for quick filters)
export const PRICE_RANGES = [
  { min: 0, max: 100, label: "Under $100" },
  { min: 100, max: 200, label: "$100 - $200" },
  { min: 200, max: 300, label: "$200 - $300" },
  { min: 300, max: 500, label: "$300 - $500" },
  { min: 500, max: 1000, label: "$500 - $1000" },
  { min: 1000, max: 9999, label: "$1000+" },
];

// Guest Count Options
export const GUEST_OPTIONS = {
  adults: { min: 1, max: 16, label: "Adults" },
  children: { min: 0, max: 5, label: "Children (2-12)" },
  infants: { min: 0, max: 5, label: "Infants (Under 2)" },
  pets: { min: 0, max: 5, label: "Pets" },
};

// Search Validation Rules
export const SEARCH_VALIDATION = {
  location: {
    minLength: 2,
    maxLength: 100,
  },
  guests: {
    min: 1,
    max: 20,
  },
  price: {
    min: 0,
    max: 10000,
  },
  dateRange: {
    maxDays: 365,
    minAdvanceBooking: 0, // days
  },
};

// Map Configuration
export const MAP_CONFIG = {
  defaultZoom: 12,
  clusterRadius: 50,
  maxZoom: 18,
  minZoom: 3,
  defaultCenter: {
    lat: 37.7749,
    lng: -122.4194, // San Francisco
  },
};

// Search Performance Limits
export const SEARCH_LIMITS = {
  maxResults: 1000,
  defaultPageSize: 20,
  maxPageSize: 100,
  searchTimeout: 30000, // 30 seconds
  cacheTimeout: 300000, // 5 minutes
};
