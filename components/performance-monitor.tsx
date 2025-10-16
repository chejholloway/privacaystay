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
        // Log performance metrics with proper typing
        if (entry.entryType === "largest-contentful-paint") {
          const lcpEntry = entry as LargestContentfulPaintEntry;
          console.log("LCP:", lcpEntry.startTime);
        }

        if (entry.entryType === "first-input") {
          const fidEntry = entry as FirstInputDelayEntry;
          console.log("FID:", fidEntry.processingStart - fidEntry.startTime);
        }

        if (entry.entryType === "layout-shift") {
          const clsEntry = entry as LayoutShiftEntry;
          if (!clsEntry.hadRecentInput) {
            console.log("CLS:", clsEntry.value);
          }
        }
      }
    });

    // Check if PerformanceObserver supports the entry types
    try {
      observer.observe({
        entryTypes: ["largest-contentful-paint", "first-input", "layout-shift"],
      });
    } catch (error) {
      // Fallback for browsers that don't support all entry types
      console.warn("Performance monitoring not fully supported:", error);
    }

    // Cleanup
    return () => observer.disconnect();
  }, []);

  return null;
}
