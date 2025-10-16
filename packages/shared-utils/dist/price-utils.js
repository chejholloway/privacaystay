"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateTotalPrice = calculateTotalPrice;
exports.calculateEffectivePricePerNight = calculateEffectivePricePerNight;
exports.applyDiscount = applyDiscount;
exports.calculatePriceRange = calculatePriceRange;
exports.formatPriceRange = formatPriceRange;
exports.calculateSavings = calculateSavings;
const date_utils_1 = require("./date-utils");
/**
 * Calculate total price for a booking
 */
function calculateTotalPrice(pricePerNight, checkIn, checkOut, cleaningFee = 0, serviceFeePercentage = 0, taxPercentage = 0) {
    const totalNights = (0, date_utils_1.calculateNights)(checkIn, checkOut);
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
        pricePerNight
    };
}
/**
 * Calculate price per night including all fees
 */
function calculateEffectivePricePerNight(priceBreakdown) {
    return priceBreakdown.totalPrice / priceBreakdown.totalNights;
}
/**
 * Apply discount to price breakdown
 */
function applyDiscount(priceBreakdown, discountPercentage) {
    const discountAmount = priceBreakdown.baseTotal * (discountPercentage / 100);
    const newBaseTotal = priceBreakdown.baseTotal - discountAmount;
    const serviceFee = newBaseTotal * (priceBreakdown.serviceFee / priceBreakdown.baseTotal);
    const subtotal = newBaseTotal + priceBreakdown.cleaningFee + serviceFee;
    const taxes = subtotal * (priceBreakdown.taxes / (priceBreakdown.baseTotal + priceBreakdown.cleaningFee + priceBreakdown.serviceFee));
    return {
        ...priceBreakdown,
        baseTotal: newBaseTotal,
        serviceFee,
        taxes,
        totalPrice: subtotal + taxes
    };
}
/**
 * Calculate price range for search filters
 */
function calculatePriceRange(minPrice, maxPrice, nights = 1, includesFees = false) {
    if (includesFees) {
        // Estimate fees (cleaning + service + tax ≈ 25% of base price)
        const feeMultiplier = 1.25;
        return {
            min: minPrice / feeMultiplier / nights,
            max: maxPrice / feeMultiplier / nights
        };
    }
    return {
        min: minPrice / nights,
        max: maxPrice / nights
    };
}
/**
 * Format price range for display
 */
function formatPriceRange(min, max, currency = 'USD') {
    const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
    return `${formatter.format(min)} - ${formatter.format(max)}`;
}
/**
 * Calculate savings amount and percentage
 */
function calculateSavings(originalPrice, discountedPrice) {
    const amount = originalPrice - discountedPrice;
    const percentage = (amount / originalPrice) * 100;
    return { amount, percentage };
}
