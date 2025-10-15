/**
 * Pagination types and interfaces for consistent pagination across the app
 */

// Base pagination state interface
export interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Pagination parameters for API requests
export interface PaginationParams {
  page: number;
  limit: number;
  offset?: number;
}

// Enhanced search response with pagination
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationState;
  meta?: {
    searchId?: string;
    executionTime?: number;
    suggestions?: string[];
  };
}

// Search-specific pagination response
export interface SearchPaginationResponse<T> extends PaginatedResponse<T> {
  filters: Record<string, any>;
  sortBy: string;
  searchQuery?: string;
}

// Pagination configuration
export interface PaginationConfig {
  defaultLimit: number;
  maxLimit: number;
  minLimit: number;
  showSizeSelector: boolean;
  showPageInfo: boolean;
  showFirstLast: boolean;
  maxVisiblePages: number;
}

// Page size options
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export type PageSize = typeof PAGE_SIZE_OPTIONS[number];

// Default pagination configuration
export const DEFAULT_PAGINATION_CONFIG: PaginationConfig = {
  defaultLimit: 20,
  maxLimit: 100,
  minLimit: 10,
  showSizeSelector: true,
  showPageInfo: true,
  showFirstLast: true,
  maxVisiblePages: 5,
};

// Pagination validation constraints
export const PAGINATION_CONSTRAINTS = {
  MIN_PAGE: 1,
  MAX_PAGE: 1000,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
  DEFAULT_LIMIT: 20,
} as const;

// Pagination hook return type
export interface UsePaginationReturn {
  // Current state
  page: number;
  limit: number;
  offset: number;
  
  // Computed values
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isFirstPage: boolean;
  isLastPage: boolean;
  
  // Actions
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  firstPage: () => void;
  lastPage: () => void;
  goToPage: (page: number) => void;
  
  // Validation
  isValidPage: (page: number) => boolean;
  getValidatedPage: (page: number) => number;
  getValidatedLimit: (limit: number) => number;
}

// URL pagination parameters
export interface PaginationUrlParams {
  page?: string;
  limit?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

// Pagination metadata for analytics
export interface PaginationAnalytics {
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  totalItems: number;
  timeOnPage?: number;
  pagesVisited: number[];
  searchId?: string;
}