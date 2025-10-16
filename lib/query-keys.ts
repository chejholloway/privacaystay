/**
 * Centralized query keys factory with hierarchical structure
 * Provides type-safe query key generation for consistent caching and invalidation
 */

import type { SearchFilters } from "@/types/search";

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

export interface BookingFilters {
  status?: string;
  userId?: string;
  propertyId?: string;
  dateRange?: DateRange;
}

export const queryKeys = {
  // Property-related queries
  properties: {
    all: ["properties"] as const,
    lists: () => [...queryKeys.properties.all, "list"] as const,
    list: (filters: SearchFilters, page: number, limit: number) =>
      [...queryKeys.properties.lists(), { filters, page, limit }] as const,
    details: () => [...queryKeys.properties.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.properties.details(), id] as const,
    availability: (id: string, dateRange: DateRange) =>
      [...queryKeys.properties.detail(id), "availability", dateRange] as const,
    reviews: (id: string) =>
      [...queryKeys.properties.detail(id), "reviews"] as const,
    amenities: (id: string) =>
      [...queryKeys.properties.detail(id), "amenities"] as const,
  },

  // Paginated property queries (for backward compatibility and specific pagination use cases)
  paginatedProperties: {
    all: ["paginatedProperties"] as const,
    lists: () => [...queryKeys.paginatedProperties.all, "list"] as const,
    list: (filters: SearchFilters, page: number, limit: number) =>
      [
        ...queryKeys.paginatedProperties.lists(),
        { filters, page, limit },
      ] as const,
  },

  // User-related queries
  users: {
    all: ["users"] as const,
    profile: (userId: string) =>
      [...queryKeys.users.all, "profile", userId] as const,
    favorites: (userId: string) =>
      [...queryKeys.users.all, "favorites", userId] as const,
    bookings: (userId: string) =>
      [...queryKeys.users.all, "bookings", userId] as const,
    reviews: (userId: string) =>
      [...queryKeys.users.all, "reviews", userId] as const,
    notifications: (userId: string) =>
      [...queryKeys.users.all, "notifications", userId] as const,
  },

  // Booking-related queries
  bookings: {
    all: ["bookings"] as const,
    lists: () => [...queryKeys.bookings.all, "list"] as const,
    list: (filters: BookingFilters) =>
      [...queryKeys.bookings.lists(), filters] as const,
    detail: (id: string) => [...queryKeys.bookings.all, "detail", id] as const,
    byProperty: (propertyId: string) =>
      [...queryKeys.bookings.all, "property", propertyId] as const,
    byUser: (userId: string) =>
      [...queryKeys.bookings.all, "user", userId] as const,
    byHost: (hostId: string) =>
      [...queryKeys.bookings.all, "host", hostId] as const,
  },

  // Review-related queries
  reviews: {
    all: ["reviews"] as const,
    lists: () => [...queryKeys.reviews.all, "list"] as const,
    byProperty: (propertyId: string) =>
      [...queryKeys.reviews.all, "property", propertyId] as const,
    byUser: (userId: string) =>
      [...queryKeys.reviews.all, "user", userId] as const,
    detail: (id: string) => [...queryKeys.reviews.all, "detail", id] as const,
    aggregation: (propertyId: string) =>
      [...queryKeys.reviews.byProperty(propertyId), "aggregation"] as const,
  },

  // Messaging-related queries
  messages: {
    all: ["messages"] as const,
    conversations: (userId: string) =>
      [...queryKeys.messages.all, "conversations", userId] as const,
    conversation: (conversationId: string) =>
      [...queryKeys.messages.all, "conversation", conversationId] as const,
    unreadCount: (userId: string) =>
      [...queryKeys.messages.all, "unread-count", userId] as const,
  },

  // Search-related queries
  search: {
    all: ["search"] as const,
    suggestions: (query: string) =>
      [...queryKeys.search.all, "suggestions", query] as const,
    filters: () => [...queryKeys.search.all, "filters"] as const,
    locations: () => [...queryKeys.search.all, "locations"] as const,
  },

  // Analytics and reporting
  analytics: {
    all: ["analytics"] as const,
    hostDashboard: (hostId: string, dateRange: DateRange) =>
      [
        ...queryKeys.analytics.all,
        "host-dashboard",
        hostId,
        dateRange,
      ] as const,
    propertyPerformance: (propertyId: string, dateRange: DateRange) =>
      [
        ...queryKeys.analytics.all,
        "property-performance",
        propertyId,
        dateRange,
      ] as const,
  },

  // System-wide queries
  system: {
    all: ["system"] as const,
    config: () => [...queryKeys.system.all, "config"] as const,
    notifications: () => [...queryKeys.system.all, "notifications"] as const,
  },
} as const;

/**
 * Utility functions for query key manipulation
 */
export const queryKeyUtils = {
  /**
   * Check if a query key matches a pattern
   */
  matches: (
    queryKey: readonly unknown[],
    pattern: readonly unknown[]
  ): boolean => {
    if (pattern.length > queryKey.length) {
      return false;
    }

    return pattern.every((item, index) => {
      if (typeof item === "object" && item !== null) {
        // For object patterns, do a deep comparison
        return JSON.stringify(queryKey[index]) === JSON.stringify(item);
      }
      return queryKey[index] === item;
    });
  },

  /**
   * Get all query keys that start with a given prefix
   */
  withPrefix: (prefix: readonly unknown[]) => ({
    queryKey: prefix,
    exact: false,
  }),

  /**
   * Get exact query key match
   */
  exact: (queryKey: readonly unknown[]) => ({
    queryKey,
    exact: true,
  }),
};

/**
 * Type helpers for query keys
 */
export type QueryKey = readonly unknown[];
