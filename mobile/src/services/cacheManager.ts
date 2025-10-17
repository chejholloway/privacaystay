import AsyncStorage from "@react-native-async-storage/async-storage";
import { Property, Booking, User } from "@vacation-rental/shared-types";
import { log } from "../utils/logger";

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
  version: string;
}

export interface CacheConfig {
  defaultTTL: number; // Time to live in milliseconds
  maxSize: number; // Maximum cache size in bytes
  version: string; // Cache version for invalidation
}

export class CacheManager {
  private static instance: CacheManager;
  private config: CacheConfig;
  private readonly CACHE_PREFIX = "@vacation_rental_cache:";
  private readonly CACHE_INDEX_KEY = "@vacation_rental_cache_index";

  private constructor() {
    this.config = {
      defaultTTL: 24 * 60 * 60 * 1000, // 24 hours
      maxSize: 50 * 1024 * 1024, // 50MB
      version: "1.0.0",
    };
  }

  public static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager();
    }
    return CacheManager.instance;
  }

  /**
   * Store data in cache with expiration
   */
  async set<T>(key: string, data: T, ttl?: number): Promise<void> {
    try {
      const expiresAt = Date.now() + (ttl || this.config.defaultTTL);
      const cacheEntry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        expiresAt,
        version: this.config.version,
      };

      const serializedData = JSON.stringify(cacheEntry);
      const cacheKey = this.getCacheKey(key);

      await AsyncStorage.setItem(cacheKey, serializedData);
      await this.updateCacheIndex(key, serializedData.length);

      // Check if we need to cleanup old entries
      await this.cleanupIfNeeded();
    } catch (error) {
      log.error("Cache set error:", error);
    }
  }

  /**
   * Retrieve data from cache
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const cacheKey = this.getCacheKey(key);
      const serializedData = await AsyncStorage.getItem(cacheKey);

      if (!serializedData) {
        return null;
      }

      const cacheEntry: CacheEntry<T> = JSON.parse(serializedData);

      // Check if cache entry is expired
      if (Date.now() > cacheEntry.expiresAt) {
        await this.remove(key);
        return null;
      }

      // Check if cache version is outdated
      if (cacheEntry.version !== this.config.version) {
        await this.remove(key);
        return null;
      }

      return cacheEntry.data;
    } catch (error) {
      log.error("Cache get error:", error);
      return null;
    }
  }

  /**
   * Remove specific cache entry
   */
  async remove(key: string): Promise<void> {
    try {
      const cacheKey = this.getCacheKey(key);
      await AsyncStorage.removeItem(cacheKey);
      await this.removeFromCacheIndex(key);
    } catch (error) {
      log.error("Cache remove error:", error);
    }
  }

  /**
   * Clear all cache entries
   */
  async clear(): Promise<void> {
    try {
      const index = await this.getCacheIndex();
      const keys = Object.keys(index).map((key) => this.getCacheKey(key));

      await AsyncStorage.multiRemove([...keys, this.CACHE_INDEX_KEY]);
    } catch (error) {
      log.error("Cache clear error:", error);
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalEntries: number;
    totalSize: number;
    oldestEntry: number | null;
    newestEntry: number | null;
  }> {
    try {
      const index = await this.getCacheIndex();
      const entries = Object.values(index);

      return {
        totalEntries: entries.length,
        totalSize: entries.reduce((sum, entry) => sum + entry.size, 0),
        oldestEntry:
          entries.length > 0
            ? Math.min(...entries.map((e) => e.timestamp))
            : null,
        newestEntry:
          entries.length > 0
            ? Math.max(...entries.map((e) => e.timestamp))
            : null,
      };
    } catch (error) {
      log.error("Cache stats error:", error);
      return {
        totalEntries: 0,
        totalSize: 0,
        oldestEntry: null,
        newestEntry: null,
      };
    }
  }

  /**
   * Validate cache integrity
   */
  async validateIntegrity(): Promise<{
    isValid: boolean;
    corruptedKeys: string[];
    repairedKeys: string[];
  }> {
    const result = {
      isValid: true,
      corruptedKeys: [] as string[],
      repairedKeys: [] as string[],
    };

    try {
      const index = await this.getCacheIndex();

      for (const [key, _indexEntry] of Object.entries(index)) {
        try {
          const cacheKey = this.getCacheKey(key);
          const serializedData = await AsyncStorage.getItem(cacheKey);

          if (!serializedData) {
            // Entry exists in index but not in storage
            result.corruptedKeys.push(key);
            await this.removeFromCacheIndex(key);
            result.repairedKeys.push(key);
            continue;
          }

          const cacheEntry = JSON.parse(serializedData);

          // Validate cache entry structure
          if (
            !cacheEntry.data ||
            !cacheEntry.timestamp ||
            !cacheEntry.expiresAt
          ) {
            result.corruptedKeys.push(key);
            await this.remove(key);
            result.repairedKeys.push(key);
          }
        } catch (error) {
          result.corruptedKeys.push(key);
          await this.remove(key);
          result.repairedKeys.push(key);
        }
      }

      result.isValid = result.corruptedKeys.length === 0;
    } catch (error) {
      log.error("Cache validation error:", error);
      result.isValid = false;
    }

    return result;
  }

  private getCacheKey(key: string): string {
    return `${this.CACHE_PREFIX}${key}`;
  }

  private async getCacheIndex(): Promise<
    Record<string, { size: number; timestamp: number }>
  > {
    try {
      const indexData = await AsyncStorage.getItem(this.CACHE_INDEX_KEY);
      return indexData ? JSON.parse(indexData) : {};
    } catch (error) {
      log.error("Cache index get error:", error);
      return {};
    }
  }

  private async updateCacheIndex(key: string, size: number): Promise<void> {
    try {
      const index = await this.getCacheIndex();
      index[key] = { size, timestamp: Date.now() };
      await AsyncStorage.setItem(this.CACHE_INDEX_KEY, JSON.stringify(index));
    } catch (error) {
      log.error("Cache index update error:", error);
    }
  }

  private async removeFromCacheIndex(key: string): Promise<void> {
    try {
      const index = await this.getCacheIndex();
      delete index[key];
      await AsyncStorage.setItem(this.CACHE_INDEX_KEY, JSON.stringify(index));
    } catch (error) {
      log.error("Cache index remove error:", error);
    }
  }

  private async cleanupIfNeeded(): Promise<void> {
    try {
      const stats = await this.getStats();

      if (stats.totalSize > this.config.maxSize) {
        await this.performCleanup();
      }
    } catch (error) {
      log.error("Cache cleanup check error:", error);
    }
  }

  private async performCleanup(): Promise<void> {
    try {
      const index = await this.getCacheIndex();
      const entries = Object.entries(index)
        .map(([key, data]) => ({ key, ...data }))
        .sort((a, b) => a.timestamp - b.timestamp); // Sort by oldest first

      let currentSize = entries.reduce((sum, entry) => sum + entry.size, 0);
      const targetSize = this.config.maxSize * 0.8; // Clean up to 80% of max size

      for (const entry of entries) {
        if (currentSize <= targetSize) break;

        await this.remove(entry.key);
        currentSize -= entry.size;
      }
    } catch (error) {
      log.error("Cache cleanup error:", error);
    }
  }
}

// Specialized cache managers for different data types
export class PropertyCacheManager {
  private cacheManager = CacheManager.getInstance();
  private readonly PROPERTY_PREFIX = "property:";
  private readonly PROPERTY_LIST_PREFIX = "property_list:";

  async cacheProperty(property: Property): Promise<void> {
    const key = `${this.PROPERTY_PREFIX}${property.id}`;
    await this.cacheManager.set(key, property, 2 * 60 * 60 * 1000); // 2 hours TTL
  }

  async getProperty(propertyId: string): Promise<Property | null> {
    const key = `${this.PROPERTY_PREFIX}${propertyId}`;
    return await this.cacheManager.get<Property>(key);
  }

  async cachePropertyList(
    searchParams: string,
    properties: Property[]
  ): Promise<void> {
    const key = `${this.PROPERTY_LIST_PREFIX}${searchParams}`;
    await this.cacheManager.set(key, properties, 30 * 60 * 1000); // 30 minutes TTL
  }

  async getPropertyList(searchParams: string): Promise<Property[] | null> {
    const key = `${this.PROPERTY_LIST_PREFIX}${searchParams}`;
    return await this.cacheManager.get<Property[]>(key);
  }
}

export class BookingCacheManager {
  private cacheManager = CacheManager.getInstance();
  private readonly BOOKING_PREFIX = "booking:";
  private readonly USER_BOOKINGS_PREFIX = "user_bookings:";

  async cacheBooking(booking: Booking): Promise<void> {
    const key = `${this.BOOKING_PREFIX}${booking.id}`;
    await this.cacheManager.set(key, booking, 60 * 60 * 1000); // 1 hour TTL
  }

  async getBooking(bookingId: string): Promise<Booking | null> {
    const key = `${this.BOOKING_PREFIX}${bookingId}`;
    return await this.cacheManager.get<Booking>(key);
  }

  async cacheUserBookings(userId: string, bookings: Booking[]): Promise<void> {
    const key = `${this.USER_BOOKINGS_PREFIX}${userId}`;
    await this.cacheManager.set(key, bookings, 30 * 60 * 1000); // 30 minutes TTL
  }

  async getUserBookings(userId: string): Promise<Booking[] | null> {
    const key = `${this.USER_BOOKINGS_PREFIX}${userId}`;
    return await this.cacheManager.get<Booking[]>(key);
  }
}
