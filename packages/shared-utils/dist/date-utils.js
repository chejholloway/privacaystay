"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDate = formatDate;
exports.calculateNights = calculateNights;
exports.isValidDateRange = isValidDateRange;
exports.getDateRange = getDateRange;
exports.formatDateRange = formatDateRange;
const date_fns_1 = require("date-fns");
/**
 * Format a date string for display
 */
function formatDate(dateString, formatStr = 'MMM dd, yyyy') {
    try {
        const date = (0, date_fns_1.parseISO)(dateString);
        return (0, date_fns_1.format)(date, formatStr);
    }
    catch (error) {
        console.error('Error formatting date:', error);
        return dateString;
    }
}
/**
 * Calculate the number of nights between check-in and check-out dates
 */
function calculateNights(checkIn, checkOut) {
    try {
        const checkInDate = (0, date_fns_1.parseISO)(checkIn);
        const checkOutDate = (0, date_fns_1.parseISO)(checkOut);
        return (0, date_fns_1.differenceInDays)(checkOutDate, checkInDate);
    }
    catch (error) {
        console.error('Error calculating nights:', error);
        return 0;
    }
}
/**
 * Check if a date range is valid (check-out after check-in)
 */
function isValidDateRange(checkIn, checkOut) {
    try {
        const checkInDate = (0, date_fns_1.parseISO)(checkIn);
        const checkOutDate = (0, date_fns_1.parseISO)(checkOut);
        return (0, date_fns_1.isAfter)(checkOutDate, checkInDate);
    }
    catch (error) {
        return false;
    }
}
/**
 * Get date range as array of date strings
 */
function getDateRange(startDate, endDate) {
    const dates = [];
    const start = (0, date_fns_1.parseISO)(startDate);
    const end = (0, date_fns_1.parseISO)(endDate);
    let currentDate = start;
    while ((0, date_fns_1.isBefore)(currentDate, end) || currentDate.getTime() === end.getTime()) {
        dates.push((0, date_fns_1.format)(currentDate, 'yyyy-MM-dd'));
        currentDate = (0, date_fns_1.addDays)(currentDate, 1);
    }
    return dates;
}
/**
 * Format date range for display
 */
function formatDateRange(checkIn, checkOut) {
    const checkInFormatted = formatDate(checkIn, 'MMM dd');
    const checkOutFormatted = formatDate(checkOut, 'MMM dd, yyyy');
    return `${checkInFormatted} - ${checkOutFormatted}`;
}
