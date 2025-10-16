// Search result caching utility

import { SearchFilters } from "@/types/search";
import { Property } from "@/types";
import { createCacheKey } from "@/lib/search-utils";

interface CacheEntry {
  data: Property[];
  totalCount: number;
  timestamp: number;
  searchId: string;
  filters: SearchFilters;
}

interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  oldestEntry: number;
  newestEntry: number;
}

class SearchCache {
  private cache = new Map<string, CacheEntry>();
  private maxSize: number;
  private ttl: number; // Time to live in milliseconds
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    size: 0,
    oldestEntry: 0,
    newestEntry: 0,
  };

  constructor(maxSize: number = 100, ttlMinutes: number = 5) {
    this.maxSize = maxSize;
    this.ttl = ttlMinutes * 60 * 1000;
  }

  /**
   * Get cached search results
   */
  get(filters: SearchFilters): CacheEntry | null {
    const key = createCacheKey(filters);
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if entry has expired
    const now = Date.now();
    if (now - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.updateStats();
      return null;
    }

    this.stats.hits++;
    return entry;
  }

  /**
   * Set cache entry
   */
  set(
    filters: SearchFilters,
    data: Property[],
    totalCount: number,
    searchId: string
  ): void {
    const key = createCacheKey(filters);
    const now = Date.now();

    // Remove oldest entries if cache is full
    if (this.cache.size >= this.maxSize) {
      this.evictOldest();
    }

    const entry: CacheEntry = {
      data,
      totalCount,
      timestamp: now,
      searchId,
      filters,
    };

    this.cache.set(key, entry);
    this.updateStats();
  }

  /**
   * Check if filters are cached
   */
  has(filters: SearchFilters): boolean {
    const key = createCacheKey(filters);
    const entry = this.cache.get(key);

    if (!entry) {
      return false;
    }

    // Check if expired
    const now = Date.now();
    if (now - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      this.updateStats();
      return false;
    }

    return true;
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    this.stats = {
      hits: 0,
      misses: 0,
      size: 0,
      oldestEntry: 0,
      newestEntry: 0,
    };
  }

  /**
   * Remove expired entries
   */
  cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    this.cache.forEach((entry, key) => {
      if (now - entry.timestamp > this.ttl) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => this.cache.delete(key));
    this.updateStats();
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Get cache hit rate
   */
  getHitRate(): number {
    const total = this.stats.hits + this.stats.misses;
    return total > 0 ? this.stats.hits / total : 0;
  }

  /**
   * Get all cached filters (for debugging)
   */
  getCachedFilters(): SearchFilters[] {
    return Array.from(this.cache.values()).map((entry) => entry.filters);
  }

  /**
   * Invalidate cache entries that might be affected by new data
   */
  invalidateRelated(propertyId?: string, location?: string): void {
    const keysToDelete: string[] = [];

    this.cache.forEach((entry, key) => {
      let shouldInvalidate = false;

      // If a specific property was updated, invalidate searches that might include it
      if (propertyId) {
        const hasProperty = entry.data.some((p) => p.id === propertyId);
        if (hasProperty) {
          shouldInvalidate = true;
        }
      }

      // If location-based, invalidate searches in that area
      if (location && entry.filters.location) {
        const entryLocation = entry.filters.location.toLowerCase();
        const targetLocation = location.toLowerCase();
        if (
          entryLocation.includes(targetLocation) ||
          targetLocation.includes(entryLocation)
        ) {
          shouldInvalidate = true;
        }
      }

      if (shouldInvalidate) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach((key) => this.cache.delete(key));
    this.updateStats();
  }

  /**
   * Prefetch related searches
   */
  getPrefetchSuggestions(currentFilters: SearchFilters): SearchFilters[] {
    const suggestions: SearchFilters[] = [];

    // Suggest searches with different price ranges
    if (currentFilters.location) {
      const priceRanges = [
        { minPrice: 0, maxPrice: 100 },
        { minPrice: 100, maxPrice: 200 },
        { minPrice: 200, maxPrice: 300 },
      ];

      priceRanges.forEach((range) => {
        if (
          range.minPrice !== currentFilters.minPrice ||
          range.maxPrice !== currentFilters.maxPrice
        ) {
          suggestions.push({
            ...currentFilters,
            ...range,
          });
        }
      });
    }

    // Suggest searches with different guest counts
    if (currentFilters.location && currentFilters.guests < 4) {
      suggestions.push({
        ...currentFilters,
        guests: currentFilters.guests + 1,
        adults: currentFilters.adults + 1,
      });
    }

    return suggestions.slice(0, 3); // Limit suggestions
  }

  /**
   * Export cache for persistence
   */
  export(): string {
    const exportData = {
      entries: Array.from(this.cache.entries()),
      stats: this.stats,
      timestamp: Date.now(),
    };
    return JSON.stringify(exportData);
  }

  /**
   * Import cache from persistence
   */
  import(data: string): boolean {
    try {
      const importData = JSON.parse(data);
      const now = Date.now();

      // Only import entries that haven't expired
      importData.entries.forEach(([key, entry]: [string, CacheEntry]) => {
        if (now - entry.timestamp < this.ttl) {
          this.cache.set(key, entry);
        }
      });

      this.updateStats();
      return true;
    } catch (error) {
      console.error("Failed to import cache:", error);
      return false;
    }
  }

  /**
   * Evict oldest entries when cache is full
   */
  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTimestamp = Date.now();

    this.cache.forEach((entry, key) => {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Update cache statistics
   */
  private updateStats(): void {
    this.stats.size = this.cache.size;

    if (this.cache.size > 0) {
      let oldest = Date.now();
      let newest = 0;

      this.cache.forEach((entry) => {
        if (entry.timestamp < oldest) {
          oldest = entry.timestamp;
        }
        if (entry.timestamp > newest) {
          newest = entry.timestamp;
        }
      });

      this.stats.oldestEntry = oldest;
      this.stats.newestEntry = newest;
    } else {
      this.stats.oldestEntry = 0;
      this.stats.newestEntry = 0;
    }
  }
}

// Create singleton instance
export const searchCache = new SearchCache();

// Auto-cleanup every 5 minutes
if (typeof window !== "undefined") {
  setInterval(
    () => {
      searchCache.cleanup();
    },
    5 * 60 * 1000
  );
}

// Persist cache to localStorage
if (typeof window !== "undefined") {
  // Load cache on startup
  const savedCache = localStorage.getItem("search-cache");
  if (savedCache) {
    searchCache.import(savedCache);
  }

  // Save cache periodically
  setInterval(
    () => {
      localStorage.setItem("search-cache", searchCache.export());
    },
    2 * 60 * 1000
  ); // Every 2 minutes

  // Save cache on page unload
  window.addEventListener("beforeunload", () => {
    localStorage.setItem("search-cache", searchCache.export());
  });
}
