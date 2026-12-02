// Base types for the mobile app

export interface Property {
  id: string;
  title: string;
  description: string;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  property_type: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  images: string[];
  amenities: string[];
  average_rating?: number | null;
  review_count: number;
  instant_book: boolean;
  host_id: string;
  created_at: string;
  updated_at: string;
}

export interface SearchFilters {
  location?: string;
  checkIn?: string;
  checkOut?: string;
  guests: number;
  adults: number;
  children: number;
  infants: number;
  pets: number;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  propertyTypes?: string[];
  essentials?: string[];
  features?: string[];
  location_features?: string[];
  safety?: string[];
  accessibility?: string[];
  priceType: "per_night" | "total";
  sortBy:
    | "relevance"
    | "price_low"
    | "price_high"
    | "rating"
    | "distance"
    | "newest";
  viewType: "grid" | "list" | "map";
  flexibleDates: boolean;
  instantBook: boolean;
  superhost: boolean;
  responseTime?: "within_hour" | "within_few_hours" | "within_day";
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  phone?: string;
  verified: boolean;
  createdAt: string;
}

export interface Booking {
  id: string;
  propertyId: string;
  userId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  createdAt: string;
  property?: Property;
}

export interface Review {
  id: string;
  propertyId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
  user?: User;
}

export interface Host {
  id: string;
  userId: string;
  bio?: string;
  responseRate: number;
  responseTime: string;
  superhost: boolean;
  verifications: string[];
  createdAt: string;
  user?: User;
}

// Navigation types
export type RootStackParamList = {
  Main: undefined;
  PropertyDetails: { propertyId: string };
  Booking: { propertyId: string };
  Profile: undefined;
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Search: undefined;
  Favorites: undefined;
  Bookings: undefined;
  Messages: undefined;
  Profile: undefined;
};

// API Response types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Error types
export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}
