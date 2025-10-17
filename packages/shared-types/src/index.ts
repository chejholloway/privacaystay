// Core entity types
export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  bio?: string | null;
  phone?: string | null;
  is_admin: boolean;
  is_host: boolean;
  created_at: string;
  updated_at: string;
}

export interface Property {
  id: string;
  host_id: string;
  title: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  latitude?: number | null;
  longitude?: number | null;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  images: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  host?: User;
  average_rating?: number | null;
  review_count?: number;
  // Enhanced search fields
  location?: string | null;
  search_vector?: string | null;
  base_price?: number | null;
  cleaning_fee?: number | null;
  service_fee_percentage?: number | null;
  minimum_stay?: number | null;
  maximum_stay?: number | null;
  instant_book?: boolean | null;
  property_type?: string | null;
  accessibility_features?: string[] | null;
}

export interface Booking {
  id: string;
  property_id: string;
  guest_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  payment_status: "unpaid" | "paid" | "refunded";
  payment_intent_id?: string | null;
  special_requests?: string | null;
  created_at: string;
  updated_at: string;
  property?: Property;
  guest?: User;
}

export interface Review {
  id: string;
  booking_id: string;
  property_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment?: string | null;
  review_type: "guest_to_host" | "host_to_guest";
  created_at: string;
  updated_at: string;
  reviewer?: User;
}

export interface Message {
  id: string;
  conversation_id: string;
  property_id?: string | null;
  sender_id: string;
  recipient_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: User;
  recipient?: User;
}

// Property Types Enum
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

// Enhanced Search Filters Interface
export interface SearchFilters {
  // Location and Geography
  location?: string;
  bounds?: MapBounds;
  latitude?: number;
  longitude?: number;
  radius?: number; // in kilometers

  // Dates and Availability
  checkIn?: string;
  checkOut?: string;
  flexibleDates?: boolean;

  // Guests and Rooms
  guests: number;
  adults: number;
  children: number;
  infants: number;
  pets: number;

  // Pricing
  minPrice?: number;
  maxPrice?: number;
  priceType: "per_night" | "total_trip";

  // Property Features
  bedrooms?: number;
  bathrooms?: number;
  propertyTypes?: PropertyType[];
  instantBook?: boolean;

  // Amenities (categorized)
  essentials?: string[]; // WiFi, Kitchen, Washer, etc.
  features?: string[]; // Pool, Hot tub, Gym, etc.
  locationFeatures?: string[]; // Beachfront, Ski-in/out, etc.
  safety?: string[]; // Smoke detector, First aid kit, etc.
  accessibility?: string[]; // Step-free access, Wide doorways, etc.

  // Host Preferences
  superhost?: boolean;
  languages?: string[];
  responseTime?: "within_hour" | "within_few_hours" | "within_day";

  // Sorting and Display
  sortBy:
    | "relevance"
    | "price_low"
    | "price_high"
    | "rating"
    | "distance"
    | "newest";
  viewType: "grid" | "list" | "map";
}

// Map Integration Types
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface PropertyMarker {
  id: string;
  latitude: number;
  longitude: number;
  price: number;
  title: string;
  image: string;
  rating?: number;
  isAvailable: boolean;
}

// API Response Types
export interface APIResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
}

export interface PaginatedResponse<T = any> extends APIResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface SearchResponse {
  data: Property[];
  count: number;
  hasMore: boolean;
  searchId: string;
  executionTime: number;
  suggestions?: string[];
}

// Price Breakdown
export interface PriceBreakdown {
  totalNights: number;
  baseTotal: number;
  cleaningFee: number;
  serviceFee: number;
  taxes: number;
  totalPrice: number;
  pricePerNight: number;
}

// User Preferences
export interface UserPreferences {
  preferredLocations: string[];
  priceRange: { min: number; max: number };
  favoriteAmenities: string[];
  propertyTypes: PropertyType[];
  averageStayDuration: number;
  bookingPatterns: {
    seasonality: string[];
    advanceBooking: number; // days in advance
    groupSize: number;
  };
}

// Error types
export interface APIError {
  code: string;
  message: string;
  details?: any;
}

// Authentication types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface UserSession {
  user: User;
  tokens: AuthTokens;
  preferences: UserPreferences;
}

// Re-export notification types
export * from "./notification";

// Re-export auth types
export * from "./auth";
