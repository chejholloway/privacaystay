import type { SearchFilters, User, Property } from '@vacation-rental/shared-types';
/**
 * Validate email format
 */
export declare function isValidEmail(email: string): boolean;
/**
 * Validate phone number format (basic validation)
 */
export declare function isValidPhone(phone: string): boolean;
/**
 * Validate search filters
 */
export declare function validateSearchFilters(filters: Partial<SearchFilters>): {
    isValid: boolean;
    errors: string[];
};
/**
 * Validate user profile data
 */
export declare function validateUserProfile(user: Partial<User>): {
    isValid: boolean;
    errors: Record<string, string>;
};
/**
 * Validate property data
 */
export declare function validateProperty(property: Partial<Property>): {
    isValid: boolean;
    errors: Record<string, string>;
};
