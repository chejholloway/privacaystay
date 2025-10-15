/**
 * API Services Index
 * Central export point for all API services
 */

// Base API service and types
export { BaseAPIService, APIError } from './base-api-service';
export type { 
  APIResponse, 
  PaginatedResponse, 
  RequestConfig 
} from './base-api-service';

// Property API service
export { PropertyAPIService } from './property-api-service';
export type {
  PropertySearchParams,
  PropertySearchResponse,
  AvailabilityParams,
  SuggestionsParams,
} from './property-api-service';

// User API service
export { UserAPIService } from './user-api-service';
export type {
  UserProfileUpdateParams,
  SignInParams,
  SignUpParams,
  PasswordResetParams,
  PasswordUpdateParams,
} from './user-api-service';

// Booking API service
export { BookingAPIService } from './booking-api-service';
export type {
  CreateBookingParams,
  UpdateBookingParams,
  BookingListParams,
} from './booking-api-service';

// Favorites API service
export { FavoritesAPIService } from './favorites-api-service';
export type {
  FavoriteToggleParams,
  FavoritesListParams,
} from './favorites-api-service';

// Import services for convenience object
import { PropertyAPIService } from './property-api-service';
import { UserAPIService } from './user-api-service';
import { BookingAPIService } from './booking-api-service';
import { FavoritesAPIService } from './favorites-api-service';

// Convenience exports for common operations
export const API = {
  Property: PropertyAPIService,
  User: UserAPIService,
  Booking: BookingAPIService,
  Favorites: FavoritesAPIService,
} as const;