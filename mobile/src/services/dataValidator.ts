import { Property, Booking } from "@vacation-rental/shared-types";
import { log } from "../utils/logger";

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ValidationRule<T> {
  name: string;
  validate: (data: T) => ValidationResult;
}

export class DataValidator {
  private static instance: DataValidator;

  private constructor() {}

  public static getInstance(): DataValidator {
    if (!DataValidator.instance) {
      DataValidator.instance = new DataValidator();
    }
    return DataValidator.instance;
  }

  /**
   * Validate property data structure and content
   */
  validateProperty(property: Record<string, unknown>): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // Required fields validation
    const requiredFields = ["id", "title", "description", "price", "location"];
    for (const field of requiredFields) {
      if (!property[field]) {
        result.errors.push(`Missing required field: ${field}`);
        result.isValid = false;
      }
    }

    // Type validation
    if (property.id && typeof property.id !== "string") {
      result.errors.push("Property ID must be a string");
      result.isValid = false;
    }

    if (
      property.price &&
      (typeof property.price !== "number" || property.price < 0)
    ) {
      result.errors.push("Property price must be a positive number");
      result.isValid = false;
    }

    if (
      property.maxGuests &&
      (typeof property.maxGuests !== "number" || property.maxGuests < 1)
    ) {
      result.errors.push("Max guests must be a positive number");
      result.isValid = false;
    }

    // Location validation
    if (property.location) {
      const location = property.location as Record<string, unknown>;
      if (!location.latitude || !location.longitude) {
        result.warnings.push("Property location missing coordinates");
      }

      if (
        typeof location.latitude !== "number" ||
        typeof location.longitude !== "number"
      ) {
        result.errors.push("Property coordinates must be numbers");
        result.isValid = false;
      }
    }

    // Images validation
    if (property.images && Array.isArray(property.images)) {
      property.images.forEach(
        (image: Record<string, unknown>, index: number) => {
          if (!image.url || typeof image.url !== "string") {
            result.warnings.push(`Image ${index} missing or invalid URL`);
          }
        }
      );
    }

    // Amenities validation
    if (property.amenities && !Array.isArray(property.amenities)) {
      result.errors.push("Property amenities must be an array");
      result.isValid = false;
    }

    return result;
  }

  /**
   * Validate booking data structure and content
   */
  validateBooking(booking: Record<string, unknown>): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // Required fields validation
    const requiredFields = [
      "id",
      "propertyId",
      "userId",
      "checkIn",
      "checkOut",
      "status",
    ];
    for (const field of requiredFields) {
      if (!booking[field]) {
        result.errors.push(`Missing required field: ${field}`);
        result.isValid = false;
      }
    }

    // Date validation
    if (booking.checkIn && booking.checkOut) {
      const checkIn = new Date(booking.checkIn as string);
      const checkOut = new Date(booking.checkOut as string);

      if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
        result.errors.push("Invalid check-in or check-out date format");
        result.isValid = false;
      } else if (checkIn >= checkOut) {
        result.errors.push("Check-in date must be before check-out date");
        result.isValid = false;
      }
    }

    // Status validation
    const validStatuses = ["pending", "confirmed", "cancelled", "completed"];
    if (booking.status && !validStatuses.includes(booking.status as string)) {
      result.errors.push(`Invalid booking status: ${booking.status}`);
      result.isValid = false;
    }

    // Guest count validation
    if (
      booking.guests &&
      (typeof booking.guests !== "number" || booking.guests < 1)
    ) {
      result.errors.push("Guest count must be a positive number");
      result.isValid = false;
    }

    // Total price validation
    if (
      booking.totalPrice &&
      (typeof booking.totalPrice !== "number" || booking.totalPrice < 0)
    ) {
      result.errors.push("Total price must be a positive number");
      result.isValid = false;
    }

    return result;
  }

  /**
   * Validate user data structure and content
   */
  validateUser(user: Record<string, unknown>): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // Required fields validation
    const requiredFields = ["id", "email"];
    for (const field of requiredFields) {
      if (!user[field]) {
        result.errors.push(`Missing required field: ${field}`);
        result.isValid = false;
      }
    }

    // Email validation
    if (user.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(user.email as string)) {
        result.errors.push("Invalid email format");
        result.isValid = false;
      }
    }

    // Phone validation (if provided)
    if (user.phone) {
      const phoneRegex = /^\+?[\d\s\-()]+$/;
      if (!phoneRegex.test(user.phone as string)) {
        result.warnings.push("Phone number format may be invalid");
      }
    }

    // Profile completeness check
    const profileFields = ["firstName", "lastName", "phone", "avatar"];
    const missingFields = profileFields.filter((field) => !user[field]);
    if (missingFields.length > 0) {
      result.warnings.push(
        `Incomplete profile: missing ${missingFields.join(", ")}`
      );
    }

    return result;
  }

  /**
   * Validate generic data structure
   */
  validateGenericData(
    data: Record<string, unknown>,
    requiredFields: string[] = []
  ): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    if (!data || typeof data !== "object") {
      result.errors.push("Data must be an object");
      result.isValid = false;
      return result;
    }

    // Check required fields
    for (const field of requiredFields) {
      if (
        !(field in data) ||
        data[field] === null ||
        data[field] === undefined
      ) {
        result.errors.push(`Missing required field: ${field}`);
        result.isValid = false;
      }
    }

    return result;
  }

  /**
   * Validate array of data items
   */
  validateArray<_T>(
    items: Record<string, unknown>[],
    validator: (item: Record<string, unknown>) => ValidationResult
  ): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    if (!Array.isArray(items)) {
      result.errors.push("Data must be an array");
      result.isValid = false;
      return result;
    }

    items.forEach((item, index) => {
      const itemResult = validator(item);
      if (!itemResult.isValid) {
        result.isValid = false;
        result.errors.push(`Item ${index}: ${itemResult.errors.join(", ")}`);
      }
      if (itemResult.warnings.length > 0) {
        result.warnings.push(
          `Item ${index}: ${itemResult.warnings.join(", ")}`
        );
      }
    });

    return result;
  }

  /**
   * Sanitize data by removing invalid fields
   */
  sanitizeProperty(property: Record<string, unknown>): Property | null {
    try {
      const validation = this.validateProperty(property);
      if (!validation.isValid) {
        log.warn("Property validation failed:", validation.errors);
        return null;
      }

      // Return sanitized property with only valid fields
      return {
        id: property.id,
        title: property.title,
        description: property.description,
        price: property.price,
        location: property.location,
        maxGuests: property.maxGuests || 1,
        bedrooms: property.bedrooms || 1,
        bathrooms: property.bathrooms || 1,
        amenities: Array.isArray(property.amenities) ? property.amenities : [],
        images: Array.isArray(property.images) ? property.images : [],
        hostId: property.hostId,
        createdAt: property.createdAt,
        updatedAt: property.updatedAt,
      } as unknown as Property;
    } catch (error) {
      log.error("Property sanitization error:", error);
      return null;
    }
  }

  /**
   * Sanitize booking data
   */
  sanitizeBooking(booking: Record<string, unknown>): Booking | null {
    try {
      const validation = this.validateBooking(booking);
      if (!validation.isValid) {
        log.warn("Booking validation failed:", validation.errors);
        return null;
      }

      return {
        id: booking.id,
        propertyId: booking.propertyId,
        userId: booking.userId,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: booking.guests || 1,
        status: booking.status,
        totalPrice: booking.totalPrice,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
      } as unknown as Booking;
    } catch (error) {
      log.error("Booking sanitization error:", error);
      return null;
    }
  }

  /**
   * Batch validate and sanitize data
   */
  batchValidate<T>(
    items: Record<string, unknown>[],
    validator: (item: Record<string, unknown>) => ValidationResult,
    sanitizer?: (item: Record<string, unknown>) => T | null
  ): {
    valid: T[];
    invalid: Record<string, unknown>[];
    validationResults: ValidationResult[];
  } {
    const valid: T[] = [];
    const invalid: Record<string, unknown>[] = [];
    const validationResults: ValidationResult[] = [];

    items.forEach((item) => {
      const result = validator(item);
      validationResults.push(result);

      if (result.isValid) {
        if (sanitizer) {
          const sanitized = sanitizer(item);
          if (sanitized) {
            valid.push(sanitized);
          } else {
            invalid.push(item);
          }
        } else {
          valid.push(item as unknown as T);
        }
      } else {
        invalid.push(item);
      }
    });

    return { valid, invalid, validationResults };
  }
}
