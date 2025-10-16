// Search validation schemas using Zod

import { z } from "zod";
import { SEARCH_VALIDATION } from "@/types/search";

// Property Type Schema
export const PropertyTypeSchema = z.enum([
  "apartment",
  "house",
  "townhouse",
  "condo",
  "studio",
  "loft",
  "cabin",
  "villa",
  "cottage",
  "bungalow",
  "room",
  "shared_room",
]);

// Map Bounds Schema
export const MapBoundsSchema = z
  .object({
    north: z.number().min(-90).max(90),
    south: z.number().min(-90).max(90),
    east: z.number().min(-180).max(180),
    west: z.number().min(-180).max(180),
  })
  .refine((data) => data.north > data.south, {
    message: "North bound must be greater than south bound",
  })
  .refine((data) => data.east > data.west, {
    message: "East bound must be greater than west bound",
  });

// Search Filters Schema
export const SearchFiltersSchema = z
  .object({
    // Location and Geography
    location: z
      .string()
      .min(SEARCH_VALIDATION.location.minLength)
      .max(SEARCH_VALIDATION.location.maxLength)
      .optional(),
    bounds: MapBoundsSchema.optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    radius: z.number().min(1).max(500).optional(), // 1km to 500km

    // Dates and Availability
    checkIn: z.string().datetime().optional(),
    checkOut: z.string().datetime().optional(),
    flexibleDates: z.boolean().default(false),

    // Guests and Rooms
    guests: z
      .number()
      .min(SEARCH_VALIDATION.guests.min)
      .max(SEARCH_VALIDATION.guests.max)
      .default(1),
    adults: z.number().min(1).max(16).default(1),
    children: z.number().min(0).max(5).default(0),
    infants: z.number().min(0).max(5).default(0),
    pets: z.number().min(0).max(5).default(0),

    // Pricing
    minPrice: z
      .number()
      .min(SEARCH_VALIDATION.price.min)
      .max(SEARCH_VALIDATION.price.max)
      .optional(),
    maxPrice: z
      .number()
      .min(SEARCH_VALIDATION.price.min)
      .max(SEARCH_VALIDATION.price.max)
      .optional(),
    priceType: z.enum(["per_night", "total_trip"]).default("per_night"),

    // Property Features
    bedrooms: z.number().min(0).max(20).optional(),
    bathrooms: z.number().min(0).max(20).optional(),
    propertyTypes: z.array(PropertyTypeSchema).optional(),
    instantBook: z.boolean().default(false),

    // Amenities (categorized)
    essentials: z.array(z.string()).optional(),
    features: z.array(z.string()).optional(),
    locationFeatures: z.array(z.string()).optional(),
    safety: z.array(z.string()).optional(),
    accessibility: z.array(z.string()).optional(),

    // Host Preferences
    superhost: z.boolean().default(false),
    languages: z.array(z.string()).optional(),
    responseTime: z
      .enum(["within_hour", "within_few_hours", "within_day"])
      .optional(),

    // Sorting and Display
    sortBy: z
      .enum([
        "relevance",
        "price_low",
        "price_high",
        "rating",
        "distance",
        "newest",
      ])
      .default("relevance"),
    viewType: z.enum(["grid", "list", "map"]).default("grid"),
  })
  .refine(
    (data) => {
      // Validate price range
      if (data.minPrice && data.maxPrice) {
        return data.minPrice <= data.maxPrice;
      }
      return true;
    },
    {
      message: "Minimum price must be less than or equal to maximum price",
      path: ["minPrice"],
    }
  )
  .refine(
    (data) => {
      // Validate date range
      if (data.checkIn && data.checkOut) {
        const checkIn = new Date(data.checkIn);
        const checkOut = new Date(data.checkOut);
        return checkOut > checkIn;
      }
      return true;
    },
    {
      message: "Check-out date must be after check-in date",
      path: ["checkOut"],
    }
  )
  .refine(
    (data) => {
      // Validate guest count matches sum
      const totalGuests = data.adults + data.children + data.infants;
      return totalGuests === data.guests;
    },
    {
      message: "Total guests must equal sum of adults, children, and infants",
      path: ["guests"],
    }
  );

// Property Marker Schema
export const PropertyMarkerSchema = z.object({
  id: z.string().uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  price: z.number().min(0),
  title: z.string().min(1).max(200),
  image: z.string().url(),
  rating: z.number().min(0).max(5).optional(),
  isAvailable: z.boolean(),
});

// Search Response Schema
export const SearchResponseSchema = z.object({
  data: z.array(z.any()), // Property schema would be defined elsewhere
  count: z.number().min(0),
  hasMore: z.boolean(),
  searchId: z.string(),
  executionTime: z.number().min(0),
  suggestions: z.array(z.string()).optional(),
});

// Saved Search Schema
export const SavedSearchSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string().min(1).max(100),
  filters: SearchFiltersSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Price Breakdown Schema
export const PriceBreakdownSchema = z.object({
  totalNights: z.number().min(1),
  baseTotal: z.number().min(0),
  cleaningFee: z.number().min(0),
  serviceFee: z.number().min(0),
  taxes: z.number().min(0),
  totalPrice: z.number().min(0),
  pricePerNight: z.number().min(0),
});

// Availability Response Schema
export const AvailabilityResponseSchema = z.object({
  available: z.boolean(),
  unavailableDates: z.array(z.string().datetime()),
  priceBreakdown: PriceBreakdownSchema.optional(),
  minimumStay: z.number().min(1),
});

// Search Analytics Schema
export const SearchAnalyticsSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().optional(),
  searchFilters: SearchFiltersSchema,
  resultsCount: z.number().min(0),
  clickedProperties: z.array(z.string().uuid()),
  sessionId: z.string(),
  createdAt: z.string().datetime(),
});

// API Request Schemas
export const SearchRequestSchema = z.object({
  filters: SearchFiltersSchema,
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
  includeUnavailable: z.boolean().default(false),
});

export const AvailabilityRequestSchema = z.object({
  propertyId: z.string().uuid(),
  checkIn: z.string().datetime(),
  checkOut: z.string().datetime(),
  guests: z.number().min(1).max(20),
});

export const SaveSearchRequestSchema = z.object({
  name: z.string().min(1).max(100),
  filters: SearchFiltersSchema,
});

export const UpdateSearchRequestSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  filters: SearchFiltersSchema.optional(),
});

export function validateUpdateSearchRequest(data: unknown) {
  return UpdateSearchRequestSchema.safeParse(data);
}

// Validation helper functions
export function validateSearchFilters(data: unknown) {
  return SearchFiltersSchema.safeParse(data);
}

export function validateSearchRequest(data: unknown) {
  return SearchRequestSchema.safeParse(data);
}

export function validateAvailabilityRequest(data: unknown) {
  return AvailabilityRequestSchema.safeParse(data);
}

export function validateSaveSearchRequest(data: unknown) {
  return SaveSearchRequestSchema.safeParse(data);
}

export function validateMapBounds(data: unknown) {
  return MapBoundsSchema.safeParse(data);
}

// Type exports for use in components
export type SearchFiltersInput = z.input<typeof SearchFiltersSchema>;
export type SearchFiltersOutput = z.output<typeof SearchFiltersSchema>;
export type SearchRequestInput = z.input<typeof SearchRequestSchema>;
export type SearchRequestOutput = z.output<typeof SearchRequestSchema>;
export type PropertyMarkerInput = z.input<typeof PropertyMarkerSchema>;
export type PropertyMarkerOutput = z.output<typeof PropertyMarkerSchema>;
