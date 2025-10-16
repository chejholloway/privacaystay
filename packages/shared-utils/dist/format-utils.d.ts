/**
 * Format currency amount
 */
export declare function formatCurrency(amount: number, currency?: string, locale?: string): string;
/**
 * Format number with commas
 */
export declare function formatNumber(num: number, locale?: string): string;
/**
 * Format guest count for display
 */
export declare function formatGuestCount(adults: number, children?: number, infants?: number): string;
/**
 * Format property features for display
 */
export declare function formatPropertyFeatures(bedrooms: number, bathrooms: number, maxGuests: number): string;
/**
 * Truncate text with ellipsis
 */
export declare function truncateText(text: string, maxLength: number): string;
/**
 * Format file size
 */
export declare function formatFileSize(bytes: number): string;
/**
 * Format distance
 */
export declare function formatDistance(distanceInKm: number): string;
