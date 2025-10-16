/**
 * Advanced search cache management utilities for TanStack Query integration
 * Provides memory optimization, intelligent prefetching, and cache analytics
 */

import { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "./query-keys";
import { SearchFilters } from "@/types/search";
import { PaginatedSearchResponse } from "./property-search-api";

export interface CacheAnalytics {
  totalEntries: number;
  totalProperties: number;
  estimatedMemoryMB: number;
  hitRate: number;
  oldestEntryAge: number;
  newestEntryAge: number;
  uniqueFilterCombinations: number;
  averagePagesPerFilter: number;
  topFilters: Array<{ filters: string; count: number }>;
}

export interface CacheCleanupResult {
  removedEntries: number;
  remainingEntries: number;
  freedMemoryMB: number;
}

export interface PrefetchStrategy {
  maxConcurrentRequests: number;
  delayBetweenBatches: number;
  maxPrefetchRange: number;
  enableRelatedSearches: boolean;
}

/**
 * Advanced search cache manager with memory optimization
 */
export class SearchCacheManager {
  private queryClient: QueryClient;
  private hitCount = 0;
  private missCount = 0;
  private memoryThresholdMB = 50;
  private maxCacheEntries = 100;

  constructor(
    queryClient: QueryClient,
    options?: {
      memoryThresholdMB?: number;
      maxCacheEntries?: number;
    }
  ) {
    this.queryClient = queryClient;
    this.memoryThresholdMB = options?.memoryThresholdMB || 50;
    this.maxCacheEntries = options?.maxCacheEntries || 100;
  }

  /**
   * Get comprehensive cache analytics
   */
  getCacheAnalytics(): CacheAnalytics {
    const cache = this.queryClient.getQueryCache();
    const searchQueries = cache.findAll({
      queryKey: queryKeys.paginatedProperties.all,
    });

    let totalProperties = 0;
    let estimatedMemoryKB = 0;
    const filterCounts = new Map<string, number>();
    let oldestTime = Date.now();
    let newestTime = 0;

    searchQueries.forEach((query) => {
      const data = query.state.data as PaginatedSearchResponse | undefined;
      if (data?.data) {
        totalProperties += data.data.length;
        estimatedMemoryKB += data.data.length * 2; // ~2KB per property

        // Track filter usage
        const filterKey = JSON.stringify(query.queryKey[1]);
        filterCounts.set(filterKey, (filterCounts.get(filterKey) || 0) + 1);

        // Track age
        const queryTime = query.state.dataUpdatedAt;
        oldestTime = Math.min(oldestTime, queryTime);
        newestTime = Math.max(newestTime, queryTime);
      }
    });

    // Calculate hit rate
    const totalRequests = this.hitCount + this.missCount;
    const hitRate = totalRequests > 0 ? this.hitCount / totalRequests : 0;

    // Get top filters
    const topFilters = Array.from(filterCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([filters, count]) => ({ filters, count }));

    return {
      totalEntries: searchQueries.length,
      totalProperties,
      estimatedMemoryMB: Math.round((estimatedMemoryKB / 1024) * 100) / 100,
      hitRate: Math.round(hitRate * 100) / 100,
      oldestEntryAge: searchQueries.length > 0 ? Date.now() - oldestTime : 0,
      newestEntryAge: searchQueries.length > 0 ? Date.now() - newestTime : 0,
      uniqueFilterCombinations: filterCounts.size,
      averagePagesPerFilter:
        filterCounts.size > 0
          ? Math.round((searchQueries.length / filterCounts.size) * 100) / 100
          : 0,
      topFilters,
    };
  }

  /**
   * Intelligent cache cleanup with LRU and memory pressure handling
   */
  performCacheCleanup(options?: {
    maxAge?: number;
    maxEntries?: number;
    forceCleanup?: boolean;
  }): CacheCleanupResult {
    const {
      maxAge = 30 * 60 * 1000, // 30 minutes
      maxEntries = this.maxCacheEntries,
      forceCleanup = false,
    } = options || {};

    const analytics = this.getCacheAnalytics();

    // Check if cleanup is needed
    if (
      !forceCleanup &&
      analytics.estimatedMemoryMB < this.memoryThresholdMB &&
      analytics.totalEntries < maxEntries
    ) {
      return {
        removedEntries: 0,
        remainingEntries: analytics.totalEntries,
        freedMemoryMB: 0,
      };
    }

    const cache = this.queryClient.getQueryCache();
    const searchQueries = cache.findAll({
      queryKey: queryKeys.paginatedProperties.all,
    });

    // Sort by access time and data freshness (LRU + staleness)
    const sortedQueries = searchQueries.sort((a, b) => {
      const aTime = a.state.dataUpdatedAt;
      const bTime = b.state.dataUpdatedAt;

      // Consider both recency and error state
      const aScore = aTime + (a.state.status === "error" ? -60000 : 0); // Penalize error state
      const bScore = bTime + (b.state.status === "error" ? -60000 : 0);

      return aScore - bScore; // Oldest/error first
    });

    let removedCount = 0;
    let freedMemoryKB = 0;
    const now = Date.now();

    sortedQueries.forEach((query, index) => {
      const lastAccessTime = query.state.dataUpdatedAt;
      const isExpired = lastAccessTime < now - maxAge;
      const isOverLimit = index >= maxEntries;
      const hasError = query.state.status === "error";

      // Remove if expired, over limit, or has error during memory pressure
      if (isExpired || isOverLimit || (forceCleanup && hasError)) {
        const data = query.state.data as PaginatedSearchResponse | undefined;
        if (data?.data) {
          freedMemoryKB += data.data.length * 2;
        }

        this.queryClient.removeQueries({
          queryKey: query.queryKey,
        });
        removedCount++;
      }
    });

    return {
      removedEntries: removedCount,
      remainingEntries: searchQueries.length - removedCount,
      freedMemoryMB: Math.round((freedMemoryKB / 1024) * 100) / 100,
    };
  }

  /**
   * Intelligent prefetching with batching and rate limiting
   */
  async prefetchSearchPages(
    filters: SearchFilters,
    currentPage: number,
    limit: number = 9,
    strategy: Partial<PrefetchStrategy> = {}
  ): Promise<void> {
    const {
      maxConcurrentRequests = 3,
      delayBetweenBatches = 100,
      maxPrefetchRange = 2,
      enableRelatedSearches = true,
    } = strategy;

    // Calculate pages to prefetch
    const pagesToPrefetch: number[] = [];

    // Add adjacent pages
    for (
      let i = Math.max(1, currentPage - maxPrefetchRange);
      i <= currentPage + maxPrefetchRange;
      i++
    ) {
      if (i !== currentPage) {
        pagesToPrefetch.push(i);
      }
    }

    // Batch prefetch requests
    for (let i = 0; i < pagesToPrefetch.length; i += maxConcurrentRequests) {
      const batch = pagesToPrefetch.slice(i, i + maxConcurrentRequests);

      const batchPromises = batch.map(async (pageNum) => {
        try {
          await this.queryClient.prefetchQuery({
            queryKey: queryKeys.paginatedProperties.list(
              filters,
              pageNum,
              limit
            ),
            queryFn: async () => {
              const { searchProperties } = await import(
                "./property-search-api"
              );
              return searchProperties({ filters, page: pageNum, limit });
            },
            staleTime: 5 * 60 * 1000,
          });
        } catch (error) {
          console.warn(`Failed to prefetch page ${pageNum}:`, error);
        }
      });

      await Promise.all(batchPromises);

      // Delay between batches to be server-friendly
      if (i + maxConcurrentRequests < pagesToPrefetch.length) {
        await new Promise((resolve) =>
          setTimeout(resolve, delayBetweenBatches)
        );
      }
    }

    // Prefetch related searches if enabled
    if (enableRelatedSearches) {
      await this.prefetchRelatedSearches(filters);
    }
  }

  /**
   * Prefetch related searches based on current filters
   */
  private async prefetchRelatedSearches(
    currentFilters: SearchFilters
  ): Promise<void> {
    const relatedFilters = this.generateRelatedFilters(currentFilters);

    // Prefetch first page of top 2 related searches
    const prefetchPromises = relatedFilters.slice(0, 2).map(async (filters) => {
      try {
        await this.queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(filters, 1, 9),
          queryFn: async () => {
            const { searchProperties } = await import("./property-search-api");
            return searchProperties({ filters, page: 1, limit: 9 });
          },
          staleTime: 5 * 60 * 1000,
        });
      } catch (error) {
        console.warn("Failed to prefetch related search:", error);
      }
    });

    await Promise.all(prefetchPromises);
  }

  /**
   * Generate related filter combinations for prefetching
   */
  private generateRelatedFilters(
    currentFilters: SearchFilters
  ): SearchFilters[] {
    const related: SearchFilters[] = [];

    // Price range variations
    if (
      currentFilters.minPrice !== undefined ||
      currentFilters.maxPrice !== undefined
    ) {
      const currentMin = currentFilters.minPrice || 0;
      const currentMax = currentFilters.maxPrice || 1000;
      const range = currentMax - currentMin;

      // Lower price range
      if (currentMin > 50) {
        related.push({
          ...currentFilters,
          minPrice: Math.max(0, currentMin - range * 0.5),
          maxPrice: currentMin + range * 0.2,
        });
      }

      // Higher price range
      related.push({
        ...currentFilters,
        minPrice: currentMax - range * 0.2,
        maxPrice: currentMax + range * 0.5,
      });
    }

    // Guest count variations
    if (currentFilters.guests && currentFilters.guests < 6) {
      related.push({
        ...currentFilters,
        guests: currentFilters.guests + 1,
        adults: (currentFilters.adults || 1) + 1,
      });
    }

    if (currentFilters.guests && currentFilters.guests > 1) {
      related.push({
        ...currentFilters,
        guests: currentFilters.guests - 1,
        adults: Math.max(1, (currentFilters.adults || 1) - 1),
      });
    }

    // Property type variations
    if (
      !currentFilters.propertyTypes ||
      currentFilters.propertyTypes.length === 0
    ) {
      related.push({
        ...currentFilters,
        propertyTypes: ["apartment", "house"],
      });
    }

    return related;
  }

  /**
   * Track cache hit/miss for analytics
   */
  trackCacheAccess(isHit: boolean): void {
    if (isHit) {
      this.hitCount++;
    } else {
      this.missCount++;
    }
  }

  /**
   * Invalidate cache entries related to a specific property or location
   */
  invalidateRelatedCache(options: {
    propertyId?: string;
    location?: string;
    filters?: Partial<SearchFilters>;
  }): void {
    const { propertyId, location, filters } = options;

    if (propertyId) {
      // Invalidate searches that might contain this property
      this.queryClient.invalidateQueries({
        queryKey: queryKeys.paginatedProperties.all,
        predicate: (query) => {
          const data = query.state.data as PaginatedSearchResponse | undefined;
          return (
            data?.data?.some((property) => property.id === propertyId) || false
          );
        },
      });
    }

    if (location) {
      // Invalidate searches in the same location
      this.queryClient.invalidateQueries({
        queryKey: queryKeys.paginatedProperties.all,
        predicate: (query) => {
          const queryFilters = query.queryKey[1] as { filters: SearchFilters };
          const queryLocation = queryFilters?.filters?.location?.toLowerCase();
          const targetLocation = location.toLowerCase();

          return (
            queryLocation?.includes(targetLocation) ||
            targetLocation.includes(queryLocation || "") ||
            false
          );
        },
      });
    }

    if (filters) {
      // Invalidate searches with similar filters
      this.queryClient.invalidateQueries({
        queryKey: queryKeys.paginatedProperties.all,
        predicate: (query) => {
          const queryFilters = query.queryKey[1] as { filters: SearchFilters };
          return this.filtersMatch(queryFilters?.filters, filters);
        },
      });
    }
  }

  /**
   * Check if filters match for cache invalidation
   */
  private filtersMatch(
    queryFilters: SearchFilters,
    targetFilters: Partial<SearchFilters>
  ): boolean {
    if (!queryFilters) {
      return false;
    }

    return Object.entries(targetFilters).some(([key, value]) => {
      const queryValue = (queryFilters as any)[key];

      if (Array.isArray(value) && Array.isArray(queryValue)) {
        return value.some((v) => queryValue.includes(v));
      }

      return queryValue === value;
    });
  }

  /**
   * Get cache entry for specific search parameters
   */
  getCachedSearch(
    filters: SearchFilters,
    page: number,
    limit: number
  ): PaginatedSearchResponse | undefined {
    const queryKey = queryKeys.paginatedProperties.list(filters, page, limit);
    const data = this.queryClient.getQueryData(queryKey) as
      | PaginatedSearchResponse
      | undefined;

    if (data) {
      this.trackCacheAccess(true);
    } else {
      this.trackCacheAccess(false);
    }

    return data;
  }

  /**
   * Warm up cache with popular searches
   */
  async warmupCache(popularFilters: SearchFilters[]): Promise<void> {
    const warmupPromises = popularFilters.map(async (filters) => {
      try {
        await this.queryClient.prefetchQuery({
          queryKey: queryKeys.paginatedProperties.list(filters, 1, 9),
          queryFn: async () => {
            const { searchProperties } = await import("./property-search-api");
            return searchProperties({ filters, page: 1, limit: 9 });
          },
          staleTime: 10 * 60 * 1000, // Longer stale time for warmup
        });
      } catch (error) {
        console.warn("Failed to warm up cache for filters:", filters, error);
      }
    });

    await Promise.all(warmupPromises);
  }
}

/**
 * Create a singleton instance for the app
 */
let cacheManagerInstance: SearchCacheManager | null = null;

export function createSearchCacheManager(
  queryClient: QueryClient
): SearchCacheManager {
  if (!cacheManagerInstance) {
    cacheManagerInstance = new SearchCacheManager(queryClient);
  }
  return cacheManagerInstance;
}

export function getSearchCacheManager(): SearchCacheManager | null {
  return cacheManagerInstance;
}
