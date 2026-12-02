import { AppState, AppStateStatus } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { batteryOptimizer } from "./BatteryOptimizer";
import { NetworkService } from "../networkService";
import { logger } from "../logging/Logger";

export interface RefreshStrategy {
  id: string;
  name: string;
  baseInterval: number; // milliseconds
  priority: "critical" | "high" | "medium" | "low";
  conditions: RefreshCondition[];
  lastRefresh: number;
  nextRefresh: number;
  isActive: boolean;
  refreshFunction: () => Promise<void>;
}

export interface RefreshCondition {
  type: "app_state" | "network" | "battery" | "time" | "user_activity";
  condition: any;
  multiplier: number; // Interval multiplier when condition is met
}

export interface RefreshMetrics {
  strategyId: string;
  timestamp: number;
  duration: number;
  success: boolean;
  dataChanged: boolean;
  error?: string;
}

class IntelligentRefreshService {
  private static instance: IntelligentRefreshService;
  private strategies: Map<string, RefreshStrategy> = new Map();
  private refreshTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private metrics: RefreshMetrics[] = [];
  private userActivityTimestamp: number = Date.now();
  private isAppActive: boolean = true;
  private maxMetricsHistory: number = 500;

  private readonly METRICS_STORAGE_KEY = "@refresh_metrics";

  private constructor() {
    this.initialize();
  }

  public static getInstance(): IntelligentRefreshService {
    if (!IntelligentRefreshService.instance) {
      IntelligentRefreshService.instance = new IntelligentRefreshService();
    }
    return IntelligentRefreshService.instance;
  }

  private initialize(): void {
    // Monitor app state changes
    AppState.addEventListener("change", this.handleAppStateChange.bind(this));

    // Monitor battery optimization changes
    batteryOptimizer.addListener(this.handleOptimizationChange.bind(this));

    // Load stored metrics
    this.loadMetrics();

    logger.info("Intelligent refresh service initialized");
  }

  private handleAppStateChange(nextAppState: AppStateStatus): void {
    const wasActive = this.isAppActive;
    this.isAppActive = nextAppState === "active";

    if (wasActive !== this.isAppActive) {
      if (this.isAppActive) {
        // App became active - trigger immediate refresh for critical strategies
        this.handleAppActivation();
      } else {
        // App went to background - adjust refresh intervals
        this.handleAppDeactivation();
      }
    }
  }

  private handleOptimizationChange(): void {
    // Recalculate all refresh intervals based on new optimization state
    this.recalculateAllIntervals();
  }

  private handleAppActivation(): void {
    logger.info("App activated - triggering critical refreshes");

    // Update user activity timestamp
    this.userActivityTimestamp = Date.now();

    // Trigger immediate refresh for critical strategies that are stale
    this.strategies.forEach(async (strategy) => {
      if (strategy.priority === "critical" && this.isStrategyStale(strategy)) {
        await this.executeRefresh(strategy.id);
      }
    });

    // Resume normal refresh intervals
    this.recalculateAllIntervals();
  }

  private handleAppDeactivation(): void {
    logger.info("App deactivated - adjusting refresh intervals");
    this.recalculateAllIntervals();
  }

  public registerStrategy(
    strategy: Omit<RefreshStrategy, "lastRefresh" | "nextRefresh" | "isActive">
  ): void {
    const fullStrategy: RefreshStrategy = {
      ...strategy,
      lastRefresh: 0,
      nextRefresh: Date.now() + strategy.baseInterval,
      isActive: true,
    };

    this.strategies.set(strategy.id, fullStrategy);
    this.scheduleRefresh(strategy.id);

    logger.info(
      `Refresh strategy registered: ${strategy.name} (${strategy.id})`
    );
  }

  public unregisterStrategy(strategyId: string): void {
    const timer = this.refreshTimers.get(strategyId);
    if (timer) {
      clearTimeout(timer);
      this.refreshTimers.delete(strategyId);
    }

    this.strategies.delete(strategyId);
    logger.info(`Refresh strategy unregistered: ${strategyId}`);
  }

  public pauseStrategy(strategyId: string): void {
    const strategy = this.strategies.get(strategyId);
    if (strategy) {
      strategy.isActive = false;

      const timer = this.refreshTimers.get(strategyId);
      if (timer) {
        clearTimeout(timer);
        this.refreshTimers.delete(strategyId);
      }

      logger.debug(`Refresh strategy paused: ${strategyId}`);
    }
  }

  public resumeStrategy(strategyId: string): void {
    const strategy = this.strategies.get(strategyId);
    if (strategy) {
      strategy.isActive = true;
      this.scheduleRefresh(strategyId);
      logger.debug(`Refresh strategy resumed: ${strategyId}`);
    }
  }

  public updateUserActivity(): void {
    this.userActivityTimestamp = Date.now();

    // Recalculate intervals for strategies that depend on user activity
    this.strategies.forEach((strategy, strategyId) => {
      const hasUserActivityCondition = strategy.conditions.some(
        (condition) => condition.type === "user_activity"
      );

      if (hasUserActivityCondition) {
        this.rescheduleRefresh(strategyId);
      }
    });
  }

  private scheduleRefresh(strategyId: string): void {
    const strategy = this.strategies.get(strategyId);
    if (!strategy || !strategy.isActive) return;

    // Clear existing timer
    const existingTimer = this.refreshTimers.get(strategyId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Calculate intelligent interval
    const interval = this.calculateIntelligentInterval(strategy);
    const delay = Math.max(0, strategy.nextRefresh - Date.now());
    const actualDelay = Math.min(delay, interval);

    const timer = setTimeout(async () => {
      await this.executeRefresh(strategyId);
    }, actualDelay);

    this.refreshTimers.set(strategyId, timer);

    logger.debug(`Refresh scheduled for ${strategy.name} in ${actualDelay}ms`);
  }

  private calculateIntelligentInterval(strategy: RefreshStrategy): number {
    let interval = strategy.baseInterval;

    // Apply condition-based multipliers
    for (const condition of strategy.conditions) {
      const multiplier = this.evaluateCondition(condition);
      interval *= multiplier;
    }

    // Apply priority-based adjustments
    const priorityMultiplier = this.getPriorityMultiplier(strategy.priority);
    interval *= priorityMultiplier;

    // Apply battery optimization
    const optimizationState = batteryOptimizer.getOptimizationState();
    const batteryMultiplier = this.getBatteryOptimizationMultiplier(
      optimizationState.optimizationLevel,
      strategy.priority
    );
    interval *= batteryMultiplier;

    // Apply network-based adjustments
    const networkMultiplier = this.getNetworkMultiplier(strategy);
    interval *= networkMultiplier;

    // Ensure minimum and maximum bounds
    const minInterval = strategy.priority === "critical" ? 30000 : 60000; // 30s or 1min
    const maxInterval = 30 * 60 * 1000; // 30 minutes

    return Math.max(minInterval, Math.min(interval, maxInterval));
  }

  private evaluateCondition(condition: RefreshCondition): number {
    switch (condition.type) {
      case "app_state":
        return this.isAppActive ? 1 : condition.multiplier;

      case "network":
        const networkService = NetworkService.getInstance();
        if (condition.condition === "offline" && !networkService.isOnline()) {
          return condition.multiplier;
        }
        if (
          condition.condition === "cellular" &&
          networkService.isCellularConnection()
        ) {
          return condition.multiplier;
        }
        return 1;

      case "battery":
        const optimizationState = batteryOptimizer.getOptimizationState();
        if (condition.condition === "low" && optimizationState.isLowBattery) {
          return condition.multiplier;
        }
        return 1;

      case "time":
        const currentHour = new Date().getHours();
        if (condition.condition.includes(currentHour)) {
          return condition.multiplier;
        }
        return 1;

      case "user_activity":
        const timeSinceActivity = Date.now() - this.userActivityTimestamp;
        const inactiveThreshold =
          condition.condition.threshold || 5 * 60 * 1000; // 5 minutes
        if (timeSinceActivity > inactiveThreshold) {
          return condition.multiplier;
        }
        return 1;

      default:
        return 1;
    }
  }

  private getPriorityMultiplier(
    priority: "critical" | "high" | "medium" | "low"
  ): number {
    const multipliers = {
      critical: 0.5, // Refresh more frequently
      high: 0.8,
      medium: 1.0,
      low: 2.0, // Refresh less frequently
    };

    return multipliers[priority];
  }

  private getBatteryOptimizationMultiplier(
    level: "normal" | "conservative" | "aggressive",
    priority: "critical" | "high" | "medium" | "low"
  ): number {
    const multipliers = {
      normal: { critical: 1, high: 1, medium: 1, low: 1 },
      conservative: { critical: 1.2, high: 1.5, medium: 2, low: 3 },
      aggressive: { critical: 1.5, high: 2, medium: 4, low: 6 },
    };

    return multipliers[level][priority];
  }

  private getNetworkMultiplier(strategy: RefreshStrategy): number {
    const networkService = NetworkService.getInstance();

    if (!networkService.isOnline()) {
      return 10; // Significantly reduce refresh frequency when offline
    }

    if (networkService.isCellularConnection()) {
      // Reduce frequency on cellular to save data
      return strategy.priority === "critical" ? 1.5 : 2;
    }

    return 1; // Normal frequency on WiFi
  }

  private async executeRefresh(strategyId: string): Promise<void> {
    const strategy = this.strategies.get(strategyId);
    if (!strategy || !strategy.isActive) return;

    const startTime = Date.now();
    let success = false;
    let dataChanged = false;
    let error: string | undefined;

    try {
      logger.debug(`Executing refresh: ${strategy.name}`);

      // Check if refresh should proceed based on current conditions
      if (!this.shouldExecuteRefresh(strategy)) {
        this.rescheduleRefresh(strategyId);
        return;
      }

      // Execute the refresh function
      const previousData = await this.getStrategyData(strategyId);
      await strategy.refreshFunction();
      const newData = await this.getStrategyData(strategyId);

      success = true;
      dataChanged = this.hasDataChanged(previousData, newData);

      // Update strategy timing
      strategy.lastRefresh = Date.now();
      strategy.nextRefresh =
        strategy.lastRefresh + this.calculateIntelligentInterval(strategy);
    } catch (err) {
      success = false;
      error = err instanceof Error ? err.message : "Unknown error";
      logger.error(`Refresh failed for ${strategy.name}:`, err);

      // Apply exponential backoff for failed refreshes
      const backoffMultiplier = this.getBackoffMultiplier(strategyId);
      strategy.nextRefresh =
        Date.now() + strategy.baseInterval * backoffMultiplier;
    }

    // Record metrics
    const metric: RefreshMetrics = {
      strategyId,
      timestamp: Date.now(),
      duration: Date.now() - startTime,
      success,
      dataChanged,
      error,
    };

    this.recordMetric(metric);

    // Schedule next refresh
    if (strategy.isActive) {
      this.scheduleRefresh(strategyId);
    }
  }

  private shouldExecuteRefresh(strategy: RefreshStrategy): boolean {
    // Don't refresh if app is in background and strategy is not critical
    if (!this.isAppActive && strategy.priority !== "critical") {
      return false;
    }

    // Don't refresh if offline (unless it's a local data refresh)
    const networkService = NetworkService.getInstance();
    if (!networkService.isOnline() && !strategy.name.includes("local")) {
      return false;
    }

    // Check battery optimization constraints
    if (
      batteryOptimizer.shouldThrottleTask("network") &&
      strategy.priority === "low"
    ) {
      return false;
    }

    return true;
  }

  private isStrategyStale(strategy: RefreshStrategy): boolean {
    const stalenessThreshold = strategy.baseInterval * 2;
    return Date.now() - strategy.lastRefresh > stalenessThreshold;
  }

  private async getStrategyData(strategyId: string): Promise<any> {
    // This would typically fetch the current data state for comparison
    // Implementation depends on your data management approach
    try {
      const key = `@strategy_data_${strategyId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  private hasDataChanged(previousData: any, newData: any): boolean {
    // Simple comparison - in practice, you might want more sophisticated comparison
    return JSON.stringify(previousData) !== JSON.stringify(newData);
  }

  private getBackoffMultiplier(strategyId: string): number {
    // Count recent failures for this strategy
    const recentFailures = this.metrics.filter(
      (metric) =>
        metric.strategyId === strategyId &&
        !metric.success &&
        metric.timestamp > Date.now() - 60 * 60 * 1000 // Last hour
    ).length;

    return Math.min(Math.pow(2, recentFailures), 8); // Max 8x backoff
  }

  private rescheduleRefresh(strategyId: string): void {
    const timer = this.refreshTimers.get(strategyId);
    if (timer) {
      clearTimeout(timer);
      this.refreshTimers.delete(strategyId);
    }

    this.scheduleRefresh(strategyId);
  }

  private recalculateAllIntervals(): void {
    this.strategies.forEach((_, strategyId) => {
      this.rescheduleRefresh(strategyId);
    });
  }

  private recordMetric(metric: RefreshMetrics): void {
    this.metrics.push(metric);

    // Limit metrics history
    if (this.metrics.length > this.maxMetricsHistory) {
      this.metrics = this.metrics.slice(-this.maxMetricsHistory);
    }

    // Persist metrics periodically
    if (this.metrics.length % 10 === 0) {
      this.saveMetrics();
    }
  }

  private async loadMetrics(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.METRICS_STORAGE_KEY);
      if (stored) {
        this.metrics = JSON.parse(stored);
      }
    } catch (error) {
      logger.error("Failed to load refresh metrics:", error);
    }
  }

  private async saveMetrics(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.METRICS_STORAGE_KEY,
        JSON.stringify(this.metrics)
      );
    } catch (error) {
      logger.error("Failed to save refresh metrics:", error);
    }
  }

  // Public API for monitoring and control
  public getStrategyStatus(strategyId: string): RefreshStrategy | undefined {
    return this.strategies.get(strategyId);
  }

  public getAllStrategies(): RefreshStrategy[] {
    return Array.from(this.strategies.values());
  }

  public getMetrics(strategyId?: string, since?: number): RefreshMetrics[] {
    let filteredMetrics = this.metrics;

    if (strategyId) {
      filteredMetrics = filteredMetrics.filter(
        (metric) => metric.strategyId === strategyId
      );
    }

    if (since) {
      filteredMetrics = filteredMetrics.filter(
        (metric) => metric.timestamp >= since
      );
    }

    return filteredMetrics;
  }

  public getStrategyMetrics(strategyId: string): {
    successRate: number;
    averageDuration: number;
    dataChangeRate: number;
    lastRefresh: number;
  } {
    const strategyMetrics = this.getMetrics(strategyId);

    if (strategyMetrics.length === 0) {
      return {
        successRate: 0,
        averageDuration: 0,
        dataChangeRate: 0,
        lastRefresh: 0,
      };
    }

    const successes = strategyMetrics.filter((metric) => metric.success).length;
    const dataChanges = strategyMetrics.filter(
      (metric) => metric.dataChanged
    ).length;
    const totalDuration = strategyMetrics.reduce(
      (sum, metric) => sum + metric.duration,
      0
    );
    const lastRefresh = Math.max(
      ...strategyMetrics.map((metric) => metric.timestamp)
    );

    return {
      successRate: successes / strategyMetrics.length,
      averageDuration: totalDuration / strategyMetrics.length,
      dataChangeRate: dataChanges / strategyMetrics.length,
      lastRefresh,
    };
  }

  public cleanup(): void {
    // Clear all timers
    this.refreshTimers.forEach((timer) => clearTimeout(timer));
    this.refreshTimers.clear();

    // Clear strategies
    this.strategies.clear();

    // Save final metrics
    this.saveMetrics();

    logger.info("Intelligent refresh service cleaned up");
  }
}

export const intelligentRefreshService =
  IntelligentRefreshService.getInstance();
