import type {
  PaginationState,
  PaginationParams,
  PaginatedResponse,
  PaginationConfig,
  PageSize,
} from "@/types/pagination";
import {
  PAGINATION_CONSTRAINTS,
  DEFAULT_PAGINATION_CONFIG,
} from "@/types/pagination";

/**
 * Validates and normalizes page number
 */
export function validatePage(page: number, totalPages?: number): number {
  // Ensure page is a positive integer
  const normalizedPage = Math.max(
    PAGINATION_CONSTRAINTS.MIN_PAGE,
    Math.floor(Math.abs(page))
  );

  // If totalPages is provided, ensure page doesn't exceed it
  if (totalPages && totalPages > 0) {
    return Math.min(normalizedPage, totalPages);
  }

  // Otherwise, just ensure it doesn't exceed max allowed
  return Math.min(normalizedPage, PAGINATION_CONSTRAINTS.MAX_PAGE);
}

/**
 * Validates and normalizes limit (page size)
 */
export function validateLimit(limit: number): number {
  return Math.min(
    Math.max(PAGINATION_CONSTRAINTS.MIN_LIMIT, Math.floor(Math.abs(limit))),
    PAGINATION_CONSTRAINTS.MAX_LIMIT
  );
}

/**
 * Calculates pagination state from parameters
 */
export function calculatePaginationState(
  page: number,
  limit: number,
  total: number
): PaginationState {
  const validatedPage = validatePage(page);
  const validatedLimit = validateLimit(limit);
  const totalPages = Math.ceil(total / validatedLimit);

  return {
    page: validatedPage,
    limit: validatedLimit,
    total,
    totalPages,
    hasNextPage: validatedPage < totalPages,
    hasPreviousPage: validatedPage > 1,
  };
}

/**
 * Calculates offset for database queries
 */
export function calculateOffset(page: number, limit: number): number {
  const validatedPage = validatePage(page);
  const validatedLimit = validateLimit(limit);
  return (validatedPage - 1) * validatedLimit;
}

/**
 * Creates pagination parameters for API requests
 */
export function createPaginationParams(
  page: number = 1,
  limit: number = PAGINATION_CONSTRAINTS.DEFAULT_LIMIT
): PaginationParams {
  const validatedPage = validatePage(page);
  const validatedLimit = validateLimit(limit);

  return {
    page: validatedPage,
    limit: validatedLimit,
    offset: calculateOffset(validatedPage, validatedLimit),
  };
}

/**
 * Checks if pagination parameters are within bounds
 */
export function isPaginationValid(
  page: number,
  limit: number,
  total?: number
): boolean {
  const validatedPage = validatePage(page);
  const validatedLimit = validateLimit(limit);

  // Check basic constraints
  if (validatedPage !== page || validatedLimit !== limit) {
    return false;
  }

  // If total is provided, check if page is within range
  if (total !== undefined) {
    const totalPages = Math.ceil(total / validatedLimit);
    return validatedPage <= totalPages;
  }

  return true;
}

/**
 * Gets the range of items being displayed (e.g., "1-20 of 100")
 */
export function getItemRange(
  page: number,
  limit: number,
  total: number
): {
  start: number;
  end: number;
  total: number;
} {
  const validatedPage = validatePage(page);
  const validatedLimit = validateLimit(limit);
  const start = (validatedPage - 1) * validatedLimit + 1;
  const end = Math.min(validatedPage * validatedLimit, total);

  return { start, end, total };
}

/**
 * Generates page numbers for pagination UI
 */
export function generatePageNumbers(
  currentPage: number,
  totalPages: number,
  maxVisible: number = DEFAULT_PAGINATION_CONFIG.maxVisiblePages
): number[] {
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const half = Math.floor(maxVisible / 2);
  let start = Math.max(1, currentPage - half);
  const end = Math.min(totalPages, start + maxVisible - 1);

  // Adjust start if we're near the end
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/**
 * Creates a paginated response object
 */
export function createPaginatedResponse<T>(
  data: T[],
  page: number,
  limit: number,
  total: number,
  meta?: Record<string, any>
): PaginatedResponse<T> {
  return {
    data,
    pagination: calculatePaginationState(page, limit, total),
    meta,
  };
}

/**
 * Extracts pagination parameters from URL search params
 */
export function extractPaginationFromUrl(searchParams: URLSearchParams): {
  page: number;
  limit: number;
} {
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(
    searchParams.get("limit") || String(PAGINATION_CONSTRAINTS.DEFAULT_LIMIT),
    10
  );

  return {
    page: validatePage(page),
    limit: validateLimit(limit),
  };
}

/**
 * Updates URL with pagination parameters
 */
export function updateUrlWithPagination(
  url: URL,
  page: number,
  limit: number
): URL {
  const newUrl = new URL(url);
  newUrl.searchParams.set("page", String(validatePage(page)));
  newUrl.searchParams.set("limit", String(validateLimit(limit)));
  return newUrl;
}

/**
 * Checks if we need to fetch more data for infinite scroll
 */
export function shouldFetchMore(
  currentPage: number,
  totalPages: number,
  threshold: number = 2
): boolean {
  return currentPage >= totalPages - threshold;
}

/**
 * Calculates the next page for infinite scroll
 */
export function getNextPageForInfiniteScroll(
  currentPage: number,
  totalPages: number
): number | null {
  const nextPage = currentPage + 1;
  return nextPage <= totalPages ? nextPage : null;
}

/**
 * Merges paginated data for infinite scroll
 */
export function mergePaginatedData<T>(
  existingData: T[],
  newData: T[],
  keyExtractor: (item: T) => string | number
): T[] {
  const existingKeys = new Set(existingData.map(keyExtractor));
  const uniqueNewData = newData.filter(
    (item) => !existingKeys.has(keyExtractor(item))
  );
  return [...existingData, ...uniqueNewData];
}

/**
 * Resets pagination to first page (useful when filters change)
 */
export function resetPagination(): PaginationParams {
  return createPaginationParams(1, PAGINATION_CONSTRAINTS.DEFAULT_LIMIT);
}

/**
 * Validates page size option
 */
export function isValidPageSize(size: number): size is PageSize {
  return [10, 20, 50, 100].includes(size);
}

/**
 * Gets the closest valid page size
 */
export function getClosestValidPageSize(size: number): PageSize {
  const sizes: PageSize[] = [10, 20, 50, 100];
  return sizes.reduce((closest, current) =>
    Math.abs(current - size) < Math.abs(closest - size) ? current : closest
  );
}
