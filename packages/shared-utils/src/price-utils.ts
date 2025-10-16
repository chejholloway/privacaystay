import type { PriceBreakdown } from "@vacation-rental/shared-types";
import { calculateNights } from "./date-utils";

/**
 * Calculate total price for a booking
 */
export function calculateTotalPrice(
  pricePerNight: number,
  checkIn: string,
  checkOut: string,
  cleaningFee: number = 0,
  serviceFeePercentage: number = 0,
  taxPercentage: number = 0
): PriceBreakdown {
  const totalNights = calculateNights(checkIn, checkOut);
  const baseTotal = pricePerNight * totalNights;
  const serviceFee = baseTotal * (serviceFeePercentage / 100);
  const subtotal = baseTotal + cleaningFee + serviceFee;
  const taxes = subtotal * (taxPercentage / 100);
  const totalPrice = subtotal + taxes;

  return {
    totalNights,
    baseTotal,
    cleaningFee,
    serviceFee,
    taxes,
    totalPrice,
    pricePerNight,
  };
}

/**
 * Calculate price per night including all fees
 */
export function calculateEffectivePricePerNight(
  priceBreakdown: PriceBreakdown
): number {
  return priceBreakdown.totalPrice / priceBreakdown.totalNights;
}

/**
 * Apply discount to price breakdown
 */
export function applyDiscount(
  priceBreakdown: PriceBreakdown,
  discountPercentage: number
): PriceBreakdown {
  const discountAmount = priceBreakdown.baseTotal * (discountPercentage / 100);
  const newBaseTotal = priceBreakdown.baseTotal - discountAmount;
  const serviceFee =
    newBaseTotal * (priceBreakdown.serviceFee / priceBreakdown.baseTotal);
  const subtotal = newBaseTotal + priceBreakdown.cleaningFee + serviceFee;
  const taxes =
    subtotal *
    (priceBreakdown.taxes /
      (priceBreakdown.baseTotal +
        priceBreakdown.cleaningFee +
        priceBreakdown.serviceFee));

  return {
    ...priceBreakdown,
    baseTotal: newBaseTotal,
    serviceFee,
    taxes,
    totalPrice: subtotal + taxes,
  };
}

/**
 * Calculate price range for search filters
 */
export function calculatePriceRange(
  minPrice: number,
  maxPrice: number,
  nights: number = 1,
  includesFees: boolean = false
): { min: number; max: number } {
  if (includesFees) {
    // Estimate fees (cleaning + service + tax ≈ 25% of base price)
    const feeMultiplier = 1.25;
    return {
      min: minPrice / feeMultiplier / nights,
      max: maxPrice / feeMultiplier / nights,
    };
  }

  return {
    min: minPrice / nights,
    max: maxPrice / nights,
  };
}

/**
 * Format price range for display
 */
export function formatPriceRange(
  min: number,
  max: number,
  currency: string = "USD"
): string {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return `${formatter.format(min)} - ${formatter.format(max)}`;
}

/**
 * Calculate savings amount and percentage
 */
export function calculateSavings(
  originalPrice: number,
  discountedPrice: number
): { amount: number; percentage: number } {
  const amount = originalPrice - discountedPrice;
  const percentage = (amount / originalPrice) * 100;

  return { amount, percentage };
}
