/**
 * Format a date string for display
 */
export declare function formatDate(dateString: string, formatStr?: string): string;
/**
 * Calculate the number of nights between check-in and check-out dates
 */
export declare function calculateNights(checkIn: string, checkOut: string): number;
/**
 * Check if a date range is valid (check-out after check-in)
 */
export declare function isValidDateRange(checkIn: string, checkOut: string): boolean;
/**
 * Get date range as array of date strings
 */
export declare function getDateRange(startDate: string, endDate: string): string[];
/**
 * Format date range for display
 */
export declare function formatDateRange(checkIn: string, checkOut: string): string;
