import React from "react";

// Performance monitoring utilities
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, number> = new Map();

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  // Measure Core Web Vitals
  measureCLS() {
    if (typeof window === "undefined") {
      return;
    }

    let clsValue = 0;
    const clsEntries: LayoutShift[] = [];

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShift[]) {
        if (!entry.hadRecentInput) {
          clsEntries.push(entry);
          clsValue += entry.value;
        }
      }
      this.metrics.set("CLS", clsValue);
    });

    observer.observe({ type: "layout-shift", buffered: true });
  }

  measureLCP() {
    if (typeof window === "undefined") {
      return;
    }

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1] as PerformanceEntry;
      this.metrics.set("LCP", lastEntry.startTime);
    });

    observer.observe({ type: "largest-contentful-paint", buffered: true });
  }

  measureFID() {
    if (typeof window === "undefined") {
      return;
    }

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEventTiming[]) {
        const fid = entry.processingStart - entry.startTime;
        this.metrics.set("FID", fid);
      }
    });

    observer.observe({ type: "first-input", buffered: true });
  }

  // Measure custom metrics
  startTiming(name: string) {
    if (typeof window === "undefined") {
      return;
    }
    performance.mark(`${name}-start`);
  }

  endTiming(name: string) {
    if (typeof window === "undefined") {
      return;
    }

    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);

    const measure = performance.getEntriesByName(name)[0];
    this.metrics.set(name, measure.duration);
  }

  // Get all metrics
  getMetrics() {
    return Object.fromEntries(this.metrics);
  }

  // Report metrics (you can send to analytics service)
  reportMetrics() {
    const metrics = this.getMetrics();

    // Log to console in development
    if (process.env.NODE_ENV === "development") {
      console.table(metrics);
    }

    // In production, you would send to your analytics service
    // Example: analytics.track('performance_metrics', metrics);

    return metrics;
  }

  // Initialize all monitoring
  init() {
    if (typeof window === "undefined") {
      return;
    }

    this.measureCLS();
    this.measureLCP();
    this.measureFID();

    // Report metrics after page load
    window.addEventListener("load", () => {
      setTimeout(() => this.reportMetrics(), 1000);
    });
  }
}

// Utility functions for React components
export const usePerformanceMonitor = () => {
  const monitor = PerformanceMonitor.getInstance();

  return {
    startTiming: monitor.startTiming.bind(monitor),
    endTiming: monitor.endTiming.bind(monitor),
    getMetrics: monitor.getMetrics.bind(monitor),
  };
};

// HOC for measuring component render time
export function withPerformanceMonitoring<T extends object>(
  Component: React.ComponentType<T>,
  componentName: string
) {
  return function PerformanceMonitoredComponent(props: T) {
    const monitor = PerformanceMonitor.getInstance();

    React.useEffect(() => {
      monitor.startTiming(`${componentName}-render`);
      return () => {
        monitor.endTiming(`${componentName}-render`);
      };
    }, [monitor, componentName]);

    return React.createElement(Component, props);
  };
}

// Types for TypeScript
interface LayoutShift extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
}

interface PerformanceEventTiming extends PerformanceEntry {
  processingStart: number;
}
