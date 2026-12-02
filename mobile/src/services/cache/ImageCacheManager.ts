import AsyncStorage from "@react-native-async-storage/async-storage";
import FastImage from "react-native-fast-image";
import { performanceMonitor } from "../performance/PerformanceMonitor";
import { logger } from "../logging/Logger";

export interface CacheConfig {
  maxCacheSize: number; // in MB
  maxCacheAge: number; // in milliseconds
  compressionQuality: number; // 0-1
  enableDiskCache: boolean;
  enableMemoryCache: boolean;
}

export interface CachedImageInfo {
  uri: string;
  localPath?: string;
  size: number;
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
}

export class ImageCacheManager {
  private static instance: ImageCacheManager;
  private config: CacheConfig;
  private cacheInfo: Map<string, CachedImageInfo> = new Map();
  private readonly CACHE_INFO_KEY = "@image_cache_info";
  private readonly DEFAULT_CONFIG: CacheConfig = {
    maxCacheSize: 100, // 100MB
    maxCacheAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    compressionQuality: 0.8,
    enableDiskCache: true,
    enableMemoryCache: true,
  };

  private constructor(config?: Partial<CacheConfig>) {
    this.config = { ...this.DEFAULT_CONFIG, ...config };
    this.initializeCache();
  }

  public static getInstance(config?: Partial<CacheConfig>): ImageCacheManager {
    if (!ImageCacheManager.instance) {
      ImageCacheManager.instance = new ImageCacheManager(config);
    }
    return ImageCacheManager.instance;
  }

  private async initializeCache(): Promise<void> {
    try {
      await this.loadCacheInfo();
      await this.cleanupExpiredCache();
      logger.info("Image cache manager initialized");
    } catch (error) {
      logger.error("Failed to initialize image cache manager:", error);
    }
  }

  private async loadCacheInfo(): Promise<void> {
    try {
      const cacheInfoJson = await AsyncStorage.getItem(this.CACHE_INFO_KEY);
      if (cacheInfoJson) {
        const cacheInfoArray: CachedImageInfo[] = JSON.parse(cacheInfoJson);
        this.cacheInfo = new Map(
          cacheInfoArray.map((info) => [info.uri, info])
        );
      }
    } catch (error) {
      logger.error("Failed to load cache info:", error);
    }
  }

  private async saveCacheInfo(): Promise<void> {
    try {
      const cacheInfoArray = Array.from(this.cacheInfo.values());
      await AsyncStorage.setItem(
        this.CACHE_INFO_KEY,
        JSON.stringify(cacheInfoArray)
      );
    } catch (error) {
      logger.error("Failed to save cache info:", error);
    }
  }

  public async preloadImages(
    urls: string[],
    priority: "low" | "normal" | "high" = "normal"
  ): Promise<void> {
    const startTime = Date.now();

    try {
      // Filter out already cached images
      const uncachedUrls = urls.filter((url) => !this.isCached(url));

      if (uncachedUrls.length === 0) {
        logger.debug("All images already cached");
        return;
      }

      // Preload images using FastImage
      const imagesToPreload = uncachedUrls.map((uri) => ({ uri, priority }));
      await FastImage.preload(imagesToPreload);

      // Update cache info
      const timestamp = Date.now();
      uncachedUrls.forEach((url) => {
        this.cacheInfo.set(url, {
          uri: url,
          size: 0, // Size will be updated when we have actual data
          timestamp,
          accessCount: 1,
          lastAccessed: timestamp,
        });
      });

      await this.saveCacheInfo();

      const preloadTime = Date.now() - startTime;
      performanceMonitor.recordMetric("image_cache_preload", preloadTime, {
        count: uncachedUrls.length,
        priority,
      });

      logger.info(
        `Preloaded ${uncachedUrls.length} images in ${preloadTime}ms`
      );
    } catch (error) {
      const preloadTime = Date.now() - startTime;
      performanceMonitor.recordMetric(
        "image_cache_preload_error",
        preloadTime,
        {
          count: urls.length,
          error: error instanceof Error ? error.message : String(error),
        }
      );
      logger.error("Image preload failed:", error);
    }
  }

  public isCached(uri: string): boolean {
    const cacheInfo = this.cacheInfo.get(uri);
    if (!cacheInfo) return false;

    // Check if cache is expired
    const isExpired =
      Date.now() - cacheInfo.timestamp > this.config.maxCacheAge;
    if (isExpired) {
      this.cacheInfo.delete(uri);
      return false;
    }

    return true;
  }

  public recordImageAccess(uri: string): void {
    const cacheInfo = this.cacheInfo.get(uri);
    if (cacheInfo) {
      cacheInfo.accessCount++;
      cacheInfo.lastAccessed = Date.now();
    } else {
      // Create new cache entry
      this.cacheInfo.set(uri, {
        uri,
        size: 0,
        timestamp: Date.now(),
        accessCount: 1,
        lastAccessed: Date.now(),
      });
    }
  }

  public async getCacheStats(): Promise<{
    totalImages: number;
    estimatedSize: number;
    oldestImage: number;
    newestImage: number;
    mostAccessed: CachedImageInfo | null;
  }> {
    const images = Array.from(this.cacheInfo.values());

    if (images.length === 0) {
      return {
        totalImages: 0,
        estimatedSize: 0,
        oldestImage: 0,
        newestImage: 0,
        mostAccessed: null,
      };
    }

    const totalSize = images.reduce((sum, img) => sum + img.size, 0);
    const timestamps = images.map((img) => img.timestamp);
    const mostAccessed = images.reduce((max, img) =>
      img.accessCount > max.accessCount ? img : max
    );

    return {
      totalImages: images.length,
      estimatedSize: totalSize,
      oldestImage: Math.min(...timestamps),
      newestImage: Math.max(...timestamps),
      mostAccessed,
    };
  }

  public async cleanupExpiredCache(): Promise<void> {
    const startTime = Date.now();
    const now = Date.now();
    let removedCount = 0;

    // Remove expired entries
    for (const [uri, info] of this.cacheInfo.entries()) {
      if (now - info.timestamp > this.config.maxCacheAge) {
        this.cacheInfo.delete(uri);
        removedCount++;
      }
    }

    // If cache is still too large, remove least recently used items
    const stats = await this.getCacheStats();
    if (stats.estimatedSize > this.config.maxCacheSize * 1024 * 1024) {
      const sortedByAccess = Array.from(this.cacheInfo.values()).sort(
        (a, b) => a.lastAccessed - b.lastAccessed
      );

      let currentSize = stats.estimatedSize;
      const targetSize = this.config.maxCacheSize * 1024 * 1024 * 0.8; // 80% of max

      for (const info of sortedByAccess) {
        if (currentSize <= targetSize) break;

        this.cacheInfo.delete(info.uri);
        currentSize -= info.size;
        removedCount++;
      }
    }

    if (removedCount > 0) {
      await this.saveCacheInfo();
    }

    const cleanupTime = Date.now() - startTime;
    performanceMonitor.recordMetric("image_cache_cleanup", cleanupTime, {
      removedCount,
    });

    logger.info(
      `Cache cleanup completed: removed ${removedCount} items in ${cleanupTime}ms`
    );
  }

  public async clearCache(): Promise<void> {
    const startTime = Date.now();

    try {
      // Clear FastImage caches
      await FastImage.clearMemoryCache();
      await FastImage.clearDiskCache();

      // Clear our cache info
      this.cacheInfo.clear();
      await AsyncStorage.removeItem(this.CACHE_INFO_KEY);

      const clearTime = Date.now() - startTime;
      performanceMonitor.recordMetric("image_cache_clear", clearTime);

      logger.info(`Image cache cleared in ${clearTime}ms`);
    } catch (error) {
      logger.error("Failed to clear image cache:", error);
    }
  }

  public updateConfig(newConfig: Partial<CacheConfig>): void {
    this.config = { ...this.config, ...newConfig };
    logger.info("Image cache config updated", newConfig);
  }

  public getConfig(): CacheConfig {
    return { ...this.config };
  }

  // Intelligent preloading based on user behavior
  public async intelligentPreload(
    currentImages: string[],
    nextProbableImages: string[] = [],
    userScrollDirection: "up" | "down" | "none" = "none"
  ): Promise<void> {
    const imagesToPreload: string[] = [];

    // Always preload current images with high priority
    imagesToPreload.push(...currentImages);

    // Preload next probable images based on scroll direction
    if (userScrollDirection === "down" && nextProbableImages.length > 0) {
      // Preload next 3-5 images when scrolling down
      imagesToPreload.push(...nextProbableImages.slice(0, 5));
    } else if (userScrollDirection === "up" && nextProbableImages.length > 0) {
      // Preload previous 2-3 images when scrolling up
      imagesToPreload.push(...nextProbableImages.slice(0, 3));
    }

    // Remove duplicates and already cached images
    const uniqueImages = [...new Set(imagesToPreload)].filter(
      (url) => !this.isCached(url)
    );

    if (uniqueImages.length > 0) {
      await this.preloadImages(uniqueImages, "normal");
    }
  }
}

// Default instance
export const imageCacheManager = ImageCacheManager.getInstance();
