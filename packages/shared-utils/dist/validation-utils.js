"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidEmail = isValidEmail;
exports.isValidPhone = isValidPhone;
exports.validateSearchFilters = validateSearchFilters;
exports.validateUserProfile = validateUserProfile;
exports.validateProperty = validateProperty;
/**
 * Validate email format
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
/**
 * Validate phone number format (basic validation)
 */
function isValidPhone(phone) {
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
}
/**
 * Validate search filters
 */
function validateSearchFilters(filters) {
    const errors = [];
    // Validate guest count
    if (filters.guests !== undefined && filters.guests < 1) {
        errors.push('Guest count must be at least 1');
    }
    // Validate price range
    if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
        if (filters.minPrice < 0) {
            errors.push('Minimum price cannot be negative');
        }
        if (filters.maxPrice < filters.minPrice) {
            errors.push('Maximum price must be greater than minimum price');
        }
    }
    // Validate date range
    if (filters.checkIn && filters.checkOut) {
        const checkIn = new Date(filters.checkIn);
        const checkOut = new Date(filters.checkOut);
        if (checkOut <= checkIn) {
            errors.push('Check-out date must be after check-in date');
        }
        if (checkIn < new Date()) {
            errors.push('Check-in date cannot be in the past');
        }
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
/**
 * Validate user profile data
 */
function validateUserProfile(user) {
    const errors = {};
    if (user.email && !isValidEmail(user.email)) {
        errors.email = 'Invalid email format';
    }
    if (user.phone && !isValidPhone(user.phone)) {
        errors.phone = 'Invalid phone number format';
    }
    if (user.full_name && user.full_name.trim().length < 2) {
        errors.full_name = 'Full name must be at least 2 characters';
    }
    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
}
/**
 * Validate property data
 */
function validateProperty(property) {
    const errors = {};
    if (!property.title || property.title.trim().length < 5) {
        errors.title = 'Title must be at least 5 characters';
    }
    if (!property.description || property.description.trim().length < 20) {
        errors.description = 'Description must be at least 20 characters';
    }
    if (property.price_per_night !== undefined && property.price_per_night <= 0) {
        errors.price_per_night = 'Price per night must be greater than 0';
    }
    if (property.max_guests !== undefined && property.max_guests < 1) {
        errors.max_guests = 'Maximum guests must be at least 1';
    }
    if (property.bedrooms !== undefined && property.bedrooms < 0) {
        errors.bedrooms = 'Bedrooms cannot be negative';
    }
    if (property.bathrooms !== undefined && property.bathrooms < 0) {
        errors.bathrooms = 'Bathrooms cannot be negative';
    }
    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
}
