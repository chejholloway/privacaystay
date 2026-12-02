import { useMemo, useCallback } from "react";
import { Property } from "@/types";

// Memoization utilities for property lists
export function usePropertyMemoization(properties: Property[]) {
  // Memoize property IDs to detect changes efficiently
  const _propertyIds = useMemo(
    () => properties.map((p) => p.id).join(","),
    [properties]
  );

  // Memoize properties with stable references
  const memoizedProperties = useMemo(
    () =>
      properties.map((property) => ({
        ...property,
        // Ensure arrays are properly memoized
        images: Array.isArray(property.images) ? property.images : [],
        amenities: Array.isArray(property.amenities) ? property.amenities : [],
      })),
    [properties] // Remove propertyIds as it's derived from properties
  );

  return memoizedProperties;
}

// Debounce utility for search and filter operations
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const debouncedCallback = useCallback(
    (...args: Parameters<T>) => {
      const debouncedFn = debounce(callback, delay);
      return debouncedFn(...args);
    },
    [callback, delay]
  );

  return debouncedCallback as T;
}

function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };

    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Throttle utility for scroll events
export function useThrottle<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const throttledCallback = useCallback(
    (...args: Parameters<T>) => {
      const throttledFn = throttle(callback, delay);
      return throttledFn(...args);
    },
    [callback, delay]
  );

  return throttledCallback as T;
}

function throttle<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), wait);
    }
  };
}

// Batch updates utility for better performance
export class BatchUpdater {
  private updates: (() => void)[] = [];
  private timeoutId: NodeJS.Timeout | null = null;

  add(update: () => void) {
    this.updates.push(update);
    this.scheduleFlush();
  }

  private scheduleFlush() {
    if (this.timeoutId) {
      return;
    }

    this.timeoutId = setTimeout(() => {
      this.flush();
    }, 0);
  }

  private flush() {
    const updates = this.updates.splice(0);
    this.timeoutId = null;

    // Execute all updates in a single batch
    updates.forEach((update) => update());
  }

  clear() {
    this.updates = [];
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}

// Memory management utilities
export function useMemoryOptimization() {
  const cleanupImageCache = useCallback(() => {
    // Clean up image cache periodically
    if ("caches" in window) {
      caches.keys().then((cacheNames) => {
        cacheNames.forEach((cacheName) => {
          if (cacheName.includes("image")) {
            caches.delete(cacheName);
          }
        });
      });
    }
  }, []);

  const optimizeMemoryUsage = useCallback(() => {
    // Force garbage collection if available (development only)
    if (process.env.NODE_ENV === "development" && "gc" in window) {
      (window as any).gc();
    }

    // Clean up image cache
    cleanupImageCache();
  }, [cleanupImageCache]);

  return {
    cleanupImageCache,
    optimizeMemoryUsage,
  };
}

// Performance measurement utilities
export function measurePerformance<T>(_name: string, fn: () => T): T {
  const _start = performance.now();
  const result = fn();
  const _end = performance.now();

  if (process.env.NODE_ENV === "development") {
    // Debug: `⚡ ${name} took ${(end - start.toFixed(2)}ms`);
  }

  return result;
}

export async function measureAsyncPerformance<T>(
  _name: string,
  fn: () => Promise<T>
): Promise<T> {
  const _start = performance.now();
  const result = await fn();
  const _end = performance.now();

  if (process.env.NODE_ENV === "development") {
    // Debug: `⚡ ${name} took ${(end - start.toFixed(2)}ms`);
  }

  return result;
}

// Intersection Observer utilities for better performance
export function createIntersectionObserver(
  callback: IntersectionObserverCallback,
  options?: IntersectionObserverInit
): IntersectionObserver {
  const defaultOptions: IntersectionObserverInit = {
    rootMargin: "50px",
    threshold: 0.1,
    ...options,
  };

  return new IntersectionObserver(callback, defaultOptions);
}

// Image preloading utilities
export function preloadImages(
  urls: string[],
  priority: boolean = false
): Promise<void[]> {
  return Promise.all(urls.map((url) => preloadImage(url, priority)));
}

function preloadImage(url: string, priority: boolean = false): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();

    if (priority) {
      // Type assertion for fetchPriority which is a newer web standard
      (img as any).fetchPriority = "high";
    }

    img.onload = () => resolve();
    img.onerror = reject;
    img.src = url;
  });
}
