"use client";

import { useEffect, useRef, useCallback } from "react";

interface PerformanceMetrics {
  renderTime: number;
  componentName: string;
  timestamp: number;
}

interface UsePerformanceMonitorOptions {
  componentName: string;
  enabled?: boolean;
  threshold?: number; // Log warning if render time exceeds this (ms)
  onMetrics?: (metrics: PerformanceMetrics) => void;
}

export function usePerformanceMonitor({
  componentName,
  enabled = false, // Disabled by default to reduce noise
  threshold = 16, // 16ms for 60fps
  onMetrics,
}: UsePerformanceMonitorOptions) {
  const renderStartTime = useRef<number>(0);
  const renderCount = useRef<number>(0);
  const totalRenderTime = useRef<number>(0);
  const lastLogTime = useRef<number>(0);

  // Start timing before render
  const startTiming = useCallback(() => {
    if (!enabled) return;
    renderStartTime.current = performance.now();
  }, [enabled]);

  // End timing after render
  const endTiming = useCallback(() => {
    if (!enabled || renderStartTime.current === 0) return;

    const renderTime = performance.now() - renderStartTime.current;
    renderCount.current += 1;
    totalRenderTime.current += renderTime;

    const metrics: PerformanceMetrics = {
      renderTime,
      componentName,
      timestamp: Date.now(),
    };

    // Only log slow renders occasionally to avoid spam
    const now = Date.now();
    if (renderTime > threshold && now - lastLogTime.current > 5000) {
      // Max once per 5 seconds
      console.warn(
        `🐌 Slow render detected in ${componentName}: ${renderTime.toFixed(2)}ms (threshold: ${threshold}ms)`
      );
      lastLogTime.current = now;
    }

    // Log average render time every 50 renders (reduced frequency)
    if (renderCount.current % 50 === 0) {
      const avgRenderTime = totalRenderTime.current / renderCount.current;
      console.log(
        `📊 ${componentName} average render time: ${avgRenderTime.toFixed(2)}ms over ${renderCount.current} renders`
      );
    }

    // Call custom metrics handler
    onMetrics?.(metrics);

    renderStartTime.current = 0;
  }, [enabled, threshold, componentName, onMetrics]);

  // Use layout effect to measure render timing - but only in production builds
  useEffect(() => {
    if (!enabled) return;
    startTiming();
    return endTiming;
  });

  return {
    startTiming,
    endTiming,
    renderCount: renderCount.current,
    averageRenderTime:
      renderCount.current > 0
        ? totalRenderTime.current / renderCount.current
        : 0,
  };
}

// Hook for monitoring list performance specifically
export function useListPerformanceMonitor(
  itemCount: number,
  componentName: string = "PropertyList"
) {
  const { startTiming, endTiming, renderCount, averageRenderTime } =
    usePerformanceMonitor({
      componentName: `${componentName}(${itemCount} items)`,
      threshold: itemCount > 50 ? 32 : 16, // Higher threshold for large lists
    });

  // Monitor memory usage for large lists
  useEffect(() => {
    if (itemCount > 100 && "memory" in performance) {
      const memoryInfo = (
        performance as {
          memory?: {
            usedJSHeapSize: number;
            totalJSHeapSize: number;
            jsHeapSizeLimit: number;
          };
        }
      ).memory;
      if (memoryInfo) {
        console.log(
          `💾 Memory usage for ${componentName} with ${itemCount} items:`,
          {
            used: `${(memoryInfo.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
            total: `${(memoryInfo.totalJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
            limit: `${(memoryInfo.jsHeapSizeLimit / 1024 / 1024).toFixed(2)}MB`,
          }
        );
      }
    }
  }, [itemCount, componentName]);

  return {
    startTiming,
    endTiming,
    renderCount,
    averageRenderTime,
  };
}

// Hook for monitoring image loading performance
export function useImagePerformanceMonitor() {
  const imageLoadTimes = useRef<Map<string, number>>(new Map());

  const trackImageLoad = useCallback((src: string, loadTime: number) => {
    imageLoadTimes.current.set(src, loadTime);

    if (loadTime > 1000) {
      // Warn for images taking longer than 1s
      console.warn(`🖼️ Slow image load: ${src} took ${loadTime.toFixed(2)}ms`);
    }
  }, []);

  const getImageStats = useCallback(() => {
    const times = Array.from(imageLoadTimes.current.values());
    if (times.length === 0) return null;

    return {
      count: times.length,
      average: times.reduce((a, b) => a + b, 0) / times.length,
      max: Math.max(...times),
      min: Math.min(...times),
    };
  }, []);

  return {
    trackImageLoad,
    getImageStats,
  };
}
