import type { PriceBreakdown } from '@vacation-rental/shared-types';
/**
 * Calculate total price for a booking
 */
export declare function calculateTotalPrice(pricePerNight: number, checkIn: string, checkOut: string, cleaningFee?: number, serviceFeePercentage?: number, taxPercentage?: number): PriceBreakdown;
/**
 * Calculate price per night including all fees
 */
export declare function calculateEffectivePricePerNight(priceBreakdown: PriceBreakdown): number;
/**
 * Apply discount to price breakdown
 */
export declare function applyDiscount(priceBreakdown: PriceBreakdown, discountPercentage: number): PriceBreakdown;
/**
 * Calculate price range for search filters
 */
export declare function calculatePriceRange(minPrice: number, maxPrice: number, nights?: number, includesFees?: boolean): {
    min: number;
    max: number;
};
/**
 * Format price range for display
 */
export declare function formatPriceRange(min: number, max: number, currency?: string): string;
/**
 * Calculate savings amount and percentage
 */
export declare function calculateSavings(originalPrice: number, discountedPrice: number): {
    amount: number;
    percentage: number;
};
