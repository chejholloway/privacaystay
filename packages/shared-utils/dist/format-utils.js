"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatCurrency = formatCurrency;
exports.formatNumber = formatNumber;
exports.formatGuestCount = formatGuestCount;
exports.formatPropertyFeatures = formatPropertyFeatures;
exports.truncateText = truncateText;
exports.formatFileSize = formatFileSize;
exports.formatDistance = formatDistance;
/**
 * Format currency amount
 */
function formatCurrency(amount, currency = 'USD', locale = 'en-US') {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
    }).format(amount);
}
/**
 * Format number with commas
 */
function formatNumber(num, locale = 'en-US') {
    return new Intl.NumberFormat(locale).format(num);
}
/**
 * Format guest count for display
 */
function formatGuestCount(adults, children = 0, infants = 0) {
    const parts = [];
    if (adults > 0) {
        parts.push(`${adults} adult${adults !== 1 ? 's' : ''}`);
    }
    if (children > 0) {
        parts.push(`${children} child${children !== 1 ? 'ren' : ''}`);
    }
    if (infants > 0) {
        parts.push(`${infants} infant${infants !== 1 ? 's' : ''}`);
    }
    return parts.join(', ');
}
/**
 * Format property features for display
 */
function formatPropertyFeatures(bedrooms, bathrooms, maxGuests) {
    const parts = [];
    if (bedrooms > 0) {
        parts.push(`${bedrooms} bedroom${bedrooms !== 1 ? 's' : ''}`);
    }
    if (bathrooms > 0) {
        parts.push(`${bathrooms} bathroom${bathrooms !== 1 ? 's' : ''}`);
    }
    parts.push(`${maxGuests} guest${maxGuests !== 1 ? 's' : ''}`);
    return parts.join(' • ');
}
/**
 * Truncate text with ellipsis
 */
function truncateText(text, maxLength) {
    if (text.length <= maxLength) {
        return text;
    }
    return text.substring(0, maxLength).trim() + '...';
}
/**
 * Format file size
 */
function formatFileSize(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0)
        return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}
/**
 * Format distance
 */
function formatDistance(distanceInKm) {
    if (distanceInKm < 1) {
        return `${Math.round(distanceInKm * 1000)}m away`;
    }
    return `${distanceInKm.toFixed(1)}km away`;
}
