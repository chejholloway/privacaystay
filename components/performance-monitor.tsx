"use client";

import { useEffect } from "react";

// Type definitions for Web Vitals entries
interface LargestContentfulPaintEntry extends PerformanceEntry {
  renderTime: number;
  loadTime: number;
  size: number;
  id: string;
  url: string;
}

interface FirstInputDelayEntry extends PerformanceEntry {
  processingStart: number;
  processingEnd: number;
  cancelable: boolean;
}

interface LayoutShiftEntry extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
  lastInputTime: number;
  sources: Array<{
    node?: Node;
    currentRect: DOMRectReadOnly;
    previousRect: DOMRectReadOnly;
  }>;
}

export function PerformanceMonitor() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    // Web Vitals monitoring
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        // Track performance metrics with proper typing
        if (entry.entryType === "largest-contentful-paint") {
          const lcpEntry = entry as LargestContentfulPaintEntry;
          // Track LCP metric (could send to analytics service)
          if (typeof window !== "undefined" && (window as any).gtag) {
            (window as any).gtag("event", "web_vitals", {
              name: "LCP",
              value: lcpEntry.startTime,
            });
          }
        }

        if (entry.entryType === "first-input") {
          const fidEntry = entry as FirstInputDelayEntry;
          // Track FID metric
          if (typeof window !== "undefined" && (window as any).gtag) {
            (window as any).gtag("event", "web_vitals", {
              name: "FID",
              value: fidEntry.processingStart - fidEntry.startTime,
            });
          }
        }

        if (entry.entryType === "layout-shift") {
          const clsEntry = entry as LayoutShiftEntry;
          if (!clsEntry.hadRecentInput) {
            // Track CLS metric
            if (typeof window !== "undefined" && (window as any).gtag) {
              (window as any).gtag("event", "web_vitals", {
                name: "CLS",
                value: clsEntry.value,
              });
            }
          }
        }
      }
    });

    // Check if PerformanceObserver supports the entry types
    try {
      observer.observe({
        entryTypes: ["largest-contentful-paint", "first-input", "layout-shift"],
      });
    } catch (_error) {
      // Fallback for browsers that don't support all entry types
      // Performance monitoring not fully supported in this browser
    }

    // Cleanup
    return () => observer.disconnect();
  }, []);

  return null;
}
