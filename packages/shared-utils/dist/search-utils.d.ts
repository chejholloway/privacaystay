import type { SearchFilters, Property } from '@vacation-rental/shared-types';
/**
 * Create search query string from filters
 */
export declare function createSearchQuery(filters: SearchFilters): string;
/**
 * Parse search query string to filters
 */
export declare function parseSearchQuery(queryString: string): Partial<SearchFilters>;
/**
 * Filter properties based on search criteria (client-side filtering)
 */
export declare function filterProperties(properties: Property[], filters: Partial<SearchFilters>): Property[];
/**
 * Sort properties based on sort criteria
 */
export declare function sortProperties(properties: Property[], sortBy: SearchFilters['sortBy']): Property[];
/**
 * Generate search suggestions based on input
 */
export declare function generateSearchSuggestions(input: string, recentSearches?: string[]): string[];
