import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "../logging/Logger";

export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

export interface AppStartupMetrics {
  appLaunchTime: number;
  jsLoadTime: number;
  firstScreenRenderTime: number;
  totalStartupTime: number;
}

export interface NavigationMetrics {
  screenName: string;
  transitionTime: number;
  timestamp: number;
}

export interface MemoryMetrics {
  usedMemory: number;
  totalMemory: number;
  timestamp: number;
}

export interface NetworkMetrics {
  url: string;
  method: string;
  duration: number;
  status: number;
  size: number;
  timestamp: number;
}

class PerformanceMonitorService {
  private metrics: PerformanceMetric[] = [];
  private startupMetrics: Partial<AppStartupMetrics> = {};
  private navigationStartTime: number = 0;
  private memoryCheckInterval: ReturnType<typeof setInterval> | null = null;
  private isMonitoring: boolean = false;

  // Storage keys
  private readonly METRICS_STORAGE_KEY = "@performance_metrics";
  private readonly MAX_STORED_METRICS = 1000;

  constructor() {
    this.initializeMonitoring();
  }

  private async initializeMonitoring(): Promise<void> {
    try {
      // Load existing metrics from storage
      await this.loadStoredMetrics();

      // Start memory monitoring
      this.startMemoryMonitoring();

      this.isMonitoring = true;
      logger.info("Performance monitoring initialized");
    } catch (error) {
      logger.error("Failed to initialize performance monitoring:", error);
    }
  }

  // App Startup Metrics
  public recordAppLaunchStart(): void {
    this.startupMetrics.appLaunchTime = Date.now();
  }

  public recordJSLoadComplete(): void {
    if (this.startupMetrics.appLaunchTime) {
      this.startupMetrics.jsLoadTime =
        Date.now() - this.startupMetrics.appLaunchTime;
    }
  }

  public recordFirstScreenRender(): void {
    if (this.startupMetrics.appLaunchTime) {
      this.startupMetrics.firstScreenRenderTime =
        Date.now() - this.startupMetrics.appLaunchTime;
      this.startupMetrics.totalStartupTime =
        this.startupMetrics.firstScreenRenderTime;

      this.recordMetric(
        "app_startup_total",
        this.startupMetrics.totalStartupTime,
        {
          jsLoadTime: this.startupMetrics.jsLoadTime,
          firstScreenRenderTime: this.startupMetrics.firstScreenRenderTime,
          platform: Platform.OS,
        }
      );
    }
  }

  // Navigation Performance
  public recordNavigationStart(_screenName: string): void {
    this.navigationStartTime = Date.now();
  }

  public recordNavigationComplete(screenName: string): void {
    if (this.navigationStartTime > 0) {
      const transitionTime = Date.now() - this.navigationStartTime;
      this.recordMetric("navigation_transition", transitionTime, {
        screenName,
        platform: Platform.OS,
      });
      this.navigationStartTime = 0;
    }
  }

  // Memory Monitoring
  private startMemoryMonitoring(): void {
    if (this.memoryCheckInterval) {
      clearInterval(this.memoryCheckInterval);
    }

    // Check memory usage every 30 seconds
    this.memoryCheckInterval = setInterval(() => {
      this.recordMemoryUsage();
    }, 30000);
  }

  private recordMemoryUsage(): void {
    if (Platform.OS === "android") {
      // On Android, we can get memory info from the native module
      // For now, we'll use a placeholder implementation
      const estimatedMemory = this.getEstimatedMemoryUsage();
      this.recordMetric("memory_usage", estimatedMemory, {
        platform: Platform.OS,
      });
    }
  }

  private getEstimatedMemoryUsage(): number {
    // Placeholder implementation - in a real app, you'd use a native module
    // to get actual memory usage
    return Math.floor(Math.random() * 100) + 50; // 50-150 MB estimate
  }

  // Network Performance
  public recordNetworkRequest(metrics: NetworkMetrics): void {
    this.recordMetric("network_request", metrics.duration, {
      url: metrics.url,
      method: metrics.method,
      status: metrics.status,
      size: metrics.size,
      platform: Platform.OS,
    });
  }

  // Generic Metric Recording
  public recordMetric(
    name: string,
    value: number,
    metadata?: Record<string, any>
  ): void {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: Date.now(),
      metadata,
    };

    this.metrics.push(metric);

    // Limit metrics array size
    if (this.metrics.length > this.MAX_STORED_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_STORED_METRICS);
    }

    // Store metrics periodically
    this.storeMetrics();

    logger.debug(`Performance metric recorded: ${name} = ${value}`, metadata);
  }

  // Custom Performance Timing
  public startTiming(name: string): () => void {
    const startTime = Date.now();

    return () => {
      const duration = Date.now() - startTime;
      this.recordMetric(name, duration);
    };
  }

  // Async operation timing
  public async timeAsync<T>(
    name: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    try {
      const result = await operation();
      const duration = Date.now() - startTime;
      this.recordMetric(name, duration, { success: true });
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.recordMetric(name, duration, {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  // Data Retrieval and Analysis
  public getMetrics(name?: string, since?: number): PerformanceMetric[] {
    let filteredMetrics = this.metrics;

    if (name) {
      filteredMetrics = filteredMetrics.filter(
        (metric) => metric.name === name
      );
    }

    if (since) {
      filteredMetrics = filteredMetrics.filter(
        (metric) => metric.timestamp >= since
      );
    }

    return filteredMetrics;
  }

  public getAverageMetric(name: string, since?: number): number {
    const metrics = this.getMetrics(name, since);
    if (metrics.length === 0) return 0;

    const sum = metrics.reduce((acc, metric) => acc + metric.value, 0);
    return sum / metrics.length;
  }

  public getPerformanceReport(): {
    startupMetrics: Partial<AppStartupMetrics>;
    averageNavigationTime: number;
    averageMemoryUsage: number;
    networkMetrics: {
      averageRequestTime: number;
      totalRequests: number;
      errorRate: number;
    };
  } {
    const now = Date.now();
    const lastHour = now - 60 * 60 * 1000;

    const _navigationMetrics = this.getMetrics(
      "navigation_transition",
      lastHour
    );
    const _memoryMetrics = this.getMetrics("memory_usage", lastHour);
    const networkMetrics = this.getMetrics("network_request", lastHour);

    const networkErrors = networkMetrics.filter(
      (metric) => metric.metadata?.status >= 400
    ).length;

    return {
      startupMetrics: this.startupMetrics,
      averageNavigationTime: this.getAverageMetric(
        "navigation_transition",
        lastHour
      ),
      averageMemoryUsage: this.getAverageMetric("memory_usage", lastHour),
      networkMetrics: {
        averageRequestTime: this.getAverageMetric("network_request", lastHour),
        totalRequests: networkMetrics.length,
        errorRate:
          networkMetrics.length > 0 ? networkErrors / networkMetrics.length : 0,
      },
    };
  }

  // Storage Management
  private async storeMetrics(): Promise<void> {
    try {
      // Only store recent metrics to avoid storage bloat
      const recentMetrics = this.metrics.slice(-500);
      await AsyncStorage.setItem(
        this.METRICS_STORAGE_KEY,
        JSON.stringify(recentMetrics)
      );
    } catch (error) {
      logger.error("Failed to store performance metrics:", error);
    }
  }

  private async loadStoredMetrics(): Promise<void> {
    try {
      const storedMetrics = await AsyncStorage.getItem(
        this.METRICS_STORAGE_KEY
      );
      if (storedMetrics) {
        this.metrics = JSON.parse(storedMetrics);
      }
    } catch (error) {
      logger.error("Failed to load stored performance metrics:", error);
    }
  }

  // Cleanup
  public cleanup(): void {
    if (this.memoryCheckInterval) {
      clearInterval(this.memoryCheckInterval);
      this.memoryCheckInterval = null;
    }
    this.isMonitoring = false;
  }

  // Export metrics for external analytics
  public async exportMetrics(): Promise<string> {
    const report = this.getPerformanceReport();
    const exportData = {
      timestamp: Date.now(),
      platform: Platform.OS,
      report,
      recentMetrics: this.metrics.slice(-100), // Last 100 metrics
    };

    return JSON.stringify(exportData, null, 2);
  }
}

export const performanceMonitor = new PerformanceMonitorService();
