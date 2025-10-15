import type { SearchFilters } from '@/types/index';

/**
 * Query key factories for consistent caching across the app
 * Following TanStack Query best practices for hierarchical keys
 */

export const queryKeys = {
  // Properties
  properties: {
    all: ['properties'] as const,
    lists: () => [...queryKeys.properties.all, 'list'] as const,
    list: (filters: Partial<SearchFilters>) => 
      [...queryKeys.properties.lists(), filters] as const,
    details: () => [...queryKeys.properties.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.properties.details(), id] as const,
    availability: (id: string, checkIn?: string, checkOut?: string) =>
      [...queryKeys.properties.detail(id), 'availability', { checkIn, checkOut }] as const,
  },

  // Search
  search: {
    all: ['search'] as const,
    results: (filters: SearchFilters, page: number, limit: number) =>
      [...queryKeys.search.all, 'results', { filters, page, limit }] as const,
    suggestions: (query: string) =>
      [...queryKeys.search.all, 'suggestions', query] as const,
    saved: (userId: string) =>
      [...queryKeys.search.all, 'saved', userId] as const,
  },

  // Paginated Properties (for TanStack Query pagination)
  paginatedProperties: {
    all: ['paginated-properties'] as const,
    lists: () => [...queryKeys.paginatedProperties.all, 'list'] as const,
    list: (filters: SearchFilters, page: number, limit: number = 9) => 
      [...queryKeys.paginatedProperties.lists(), { filters, page, limit }] as const,
    prefetch: (filters: SearchFilters, page: number, limit: number = 9) =>
      [...queryKeys.paginatedProperties.all, 'prefetch', { filters, page, limit }] as const,
  },

  // User
  user: {
    all: ['user'] as const,
    profile: (id: string) => [...queryKeys.user.all, 'profile', id] as const,
    favorites: (userId: string) => [...queryKeys.user.all, 'favorites', userId] as const,
    bookings: (userId: string) => [...queryKeys.user.all, 'bookings', userId] as const,
  },

  // Favorites (dedicated section for better organization)
  favorites: {
    all: ['favorites'] as const,
    lists: () => [...queryKeys.favorites.all, 'list'] as const,
    list: (userId: string) => [...queryKeys.favorites.lists(), userId] as const,
  },

  // Bookings
  bookings: {
    all: ['bookings'] as const,
    lists: () => [...queryKeys.bookings.all, 'list'] as const,
    list: (filters: Record<string, any>) => 
      [...queryKeys.bookings.lists(), filters] as const,
    details: () => [...queryKeys.bookings.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.bookings.details(), id] as const,
  },

  // Reviews
  reviews: {
    all: ['reviews'] as const,
    byProperty: (propertyId: string) => 
      [...queryKeys.reviews.all, 'property', propertyId] as const,
    byUser: (userId: string) => 
      [...queryKeys.reviews.all, 'user', userId] as const,
  },

  // Messages
  messages: {
    all: ['messages'] as const,
    conversations: (userId: string) => 
      [...queryKeys.messages.all, 'conversations', userId] as const,
    conversation: (conversationId: string) => 
      [...queryKeys.messages.all, 'conversation', conversationId] as const,
  },
} as const;

/**
 * Helper function to invalidate related queries
 */
export const getInvalidationKeys = {
  // When a property is updated, invalidate all property-related queries
  onPropertyUpdate: (propertyId: string) => [
    queryKeys.properties.detail(propertyId),
    queryKeys.properties.lists(),
    queryKeys.search.all,
  ],

  // When a booking is created/updated, invalidate related queries
  onBookingUpdate: (propertyId: string, userId: string) => [
    queryKeys.bookings.all,
    queryKeys.user.bookings(userId),
    queryKeys.properties.availability(propertyId),
  ],

  // When search filters change, invalidate search results
  onSearchFiltersChange: () => [
    queryKeys.search.all,
  ],

  // When user favorites change
  onFavoritesUpdate: (userId: string) => [
    queryKeys.user.favorites(userId),
  ],
};