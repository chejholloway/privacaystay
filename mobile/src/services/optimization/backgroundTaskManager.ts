import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { batteryOptimizer } from './BatteryOptimizer';
import { NetworkService } from '../networkService';
import { logger } from '../logging/Logger';

export interface BackgroundTask {
  id: string;
  name: string;
  priority: 'high' | 'medium' | 'low';
  interval: number; // milliseconds
  lastRun: number;
  nextRun: number;
  isActive: boolean;
  canRunInBackground: boolean;
  execute: () => Promise<void>;
}

export interface TaskExecutionResult {
  taskId: string;
  success: boolean;
  duration: number;
  error?: string;
  timestamp: number;
}

class BackgroundTaskManagerService {
  private static instance: BackgroundTaskManagerService;
  private tasks: Map<string, BackgroundTask> = new Map();
  private taskTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private isBackgroundMode: boolean = false;
  private executionHistory: TaskExecutionResult[] = [];
  private maxHistorySize: number = 100;

  private constructor() {
    this.initialize();
  }

  public static getInstance(): BackgroundTaskManagerService {
    if (!BackgroundTaskManagerService.instance) {
      BackgroundTaskManagerService.instance =
        new BackgroundTaskManagerService();
    }
    return BackgroundTaskManagerService.instance;
  }

  private initialize(): void {
    // Monitor app state changes
    AppState.addEventListener('change', this.handleAppStateChange.bind(this));

    // Monitor battery optimization state
    batteryOptimizer.addListener(this.handleOptimizationStateChange.bind(this));

    logger.info('Background task manager initialized');
  }

  private handleAppStateChange(nextAppState: AppStateStatus): void {
    const wasBackground = this.isBackgroundMode;
    this.isBackgroundMode =
      nextAppState === 'background' || nextAppState === 'inactive';

    if (wasBackground !== this.isBackgroundMode) {
      if (this.isBackgroundMode) {
        this.optimizeForBackground();
      } else {
        this.optimizeForForeground();
      }
    }
  }

  private handleOptimizationStateChange(): void {
    // Adjust task scheduling based on optimization state
    this.rescheduleAllTasks();
  }

  private optimizeForBackground(): void {
    logger.info('Optimizing tasks for background mode');

    // Pause low-priority tasks that can't run in background
    this.tasks.forEach(task => {
      if (!task.canRunInBackground && task.priority === 'low') {
        this.pauseTask(task.id);
      }
    });

    // Increase intervals for remaining tasks
    this.rescheduleAllTasks();
  }

  private optimizeForForeground(): void {
    logger.info('Optimizing tasks for foreground mode');

    // Resume all paused tasks
    this.tasks.forEach(task => {
      if (!task.isActive) {
        this.resumeTask(task.id);
      }
    });

    // Reset intervals to normal
    this.rescheduleAllTasks();
  }

  public registerTask(
    task: Omit<BackgroundTask, 'lastRun' | 'nextRun' | 'isActive'>
  ): void {
    const fullTask: BackgroundTask = {
      ...task,
      lastRun: 0,
      nextRun: Date.now() + task.interval,
      isActive: true,
    };

    this.tasks.set(task.id, fullTask);
    this.scheduleTask(task.id);

    logger.info(`Background task registered: ${task.name} (${task.id})`);
  }

  public unregisterTask(taskId: string): void {
    const timer = this.taskTimers.get(taskId);
    if (timer) {
      clearTimeout(timer);
      this.taskTimers.delete(taskId);
    }

    this.tasks.delete(taskId);
    logger.info(`Background task unregistered: ${taskId}`);
  }

  public pauseTask(taskId: string): void {
    const task = this.tasks.get(taskId);
    if (task) {
      task.isActive = false;

      const timer = this.taskTimers.get(taskId);
      if (timer) {
        clearTimeout(timer);
        this.taskTimers.delete(taskId);
      }

      logger.debug(`Task paused: ${taskId}`);
    }
  }

  public resumeTask(taskId: string): void {
    const task = this.tasks.get(taskId);
    if (task) {
      task.isActive = true;
      this.scheduleTask(taskId);
      logger.debug(`Task resumed: ${taskId}`);
    }
  }

  public updateTaskInterval(taskId: string, newInterval: number): void {
    const task = this.tasks.get(taskId);
    if (task) {
      task.interval = newInterval;
      task.nextRun = Date.now() + newInterval;

      if (task.isActive) {
        this.rescheduleTask(taskId);
      }
    }
  }

  private scheduleTask(taskId: string): void {
    const task = this.tasks.get(taskId);
    if (!task || !task.isActive) return;

    // Clear existing timer
    const existingTimer = this.taskTimers.get(taskId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Calculate delay with optimization adjustments
    const baseDelay = Math.max(0, task.nextRun - Date.now());
    const optimizedDelay = this.getOptimizedDelay(task, baseDelay);

    const timer = setTimeout(async () => {
      await this.executeTask(taskId);
    }, optimizedDelay);

    this.taskTimers.set(taskId, timer);
  }

  private getOptimizedDelay(task: BackgroundTask, baseDelay: number): number {
    const optimizationState = batteryOptimizer.getOptimizationState();

    // Apply battery optimization multipliers
    let multiplier = 1;

    if (optimizationState.optimizationLevel === 'conservative') {
      multiplier = task.priority === 'high' ? 1.5 : 2;
    } else if (optimizationState.optimizationLevel === 'aggressive') {
      multiplier = task.priority === 'high' ? 2 : 4;
    }

    // Additional delay for background mode
    if (this.isBackgroundMode && !task.canRunInBackground) {
      multiplier *= 2;
    }

    // Network-based adjustments
    const networkService = NetworkService.getInstance();
    if (!networkService.isOnline() && task.name.includes('sync')) {
      multiplier *= 3; // Delay sync tasks when offline
    }

    return Math.min(baseDelay * multiplier, 5 * 60 * 1000); // Max 5 minutes delay
  }

  private async executeTask(taskId: string): Promise<void> {
    const task = this.tasks.get(taskId);
    if (!task || !task.isActive) return;

    const startTime = Date.now();
    let success = false;
    let error: string | undefined;

    try {
      // Check if task should run based on current conditions
      if (!this.shouldExecuteTask(task)) {
        this.rescheduleTask(taskId);
        return;
      }

      logger.debug(`Executing background task: ${task.name}`);

      await task.execute();
      success = true;

      // Update task timing
      task.lastRun = Date.now();
      task.nextRun = task.lastRun + task.interval;
    } catch (err) {
      success = false;
      error = err instanceof Error ? err.message : 'Unknown error';
      logger.error(`Background task failed: ${task.name}`, err);

      // Exponential backoff for failed tasks
      const backoffMultiplier = this.getBackoffMultiplier(taskId);
      task.nextRun = Date.now() + task.interval * backoffMultiplier;
    }

    // Record execution result
    const result: TaskExecutionResult = {
      taskId,
      success,
      duration: Date.now() - startTime,
      error,
      timestamp: Date.now(),
    };

    this.recordExecution(result);

    // Schedule next execution
    if (task.isActive) {
      this.scheduleTask(taskId);
    }
  }

  private shouldExecuteTask(task: BackgroundTask): boolean {
    // Don't run background-incompatible tasks in background
    if (this.isBackgroundMode && !task.canRunInBackground) {
      return false;
    }

    // Check battery optimization constraints
    if (
      batteryOptimizer.shouldThrottleTask('background') &&
      task.priority === 'low'
    ) {
      return false;
    }

    // Check network requirements for sync tasks
    if (
      task.name.includes('sync') &&
      !NetworkService.getInstance().isOnline()
    ) {
      return false;
    }

    return true;
  }

  private getBackoffMultiplier(taskId: string): number {
    // Count recent failures for this task
    const recentFailures = this.executionHistory.filter(
      result =>
        result.taskId === taskId &&
        !result.success &&
        result.timestamp > Date.now() - 60 * 60 * 1000 // Last hour
    ).length;

    return Math.min(Math.pow(2, recentFailures), 8); // Max 8x backoff
  }

  private rescheduleTask(taskId: string): void {
    const timer = this.taskTimers.get(taskId);
    if (timer) {
      clearTimeout(timer);
      this.taskTimers.delete(taskId);
    }

    this.scheduleTask(taskId);
  }

  private rescheduleAllTasks(): void {
    this.tasks.forEach((_, taskId) => {
      this.rescheduleTask(taskId);
    });
  }

  private recordExecution(result: TaskExecutionResult): void {
    this.executionHistory.push(result);

    // Limit history size
    if (this.executionHistory.length > this.maxHistorySize) {
      this.executionHistory = this.executionHistory.slice(-this.maxHistorySize);
    }
  }

  // Public API for monitoring
  public getTaskStatus(taskId: string): BackgroundTask | undefined {
    return this.tasks.get(taskId);
  }

  public getAllTasks(): BackgroundTask[] {
    return Array.from(this.tasks.values());
  }

  public getExecutionHistory(taskId?: string): TaskExecutionResult[] {
    if (taskId) {
      return this.executionHistory.filter(result => result.taskId === taskId);
    }
    return [...this.executionHistory];
  }

  public getTaskMetrics(taskId: string): {
    successRate: number;
    averageDuration: number;
    lastExecution: number;
    failureCount: number;
  } {
    const taskHistory = this.getExecutionHistory(taskId);

    if (taskHistory.length === 0) {
      return {
        successRate: 0,
        averageDuration: 0,
        lastExecution: 0,
        failureCount: 0,
      };
    }

    const successes = taskHistory.filter(result => result.success).length;
    const totalDuration = taskHistory.reduce(
      (sum, result) => sum + result.duration,
      0
    );
    const failures = taskHistory.filter(result => !result.success).length;
    const lastExecution = Math.max(
      ...taskHistory.map(result => result.timestamp)
    );

    return {
      successRate: successes / taskHistory.length,
      averageDuration: totalDuration / taskHistory.length,
      lastExecution,
      failureCount: failures,
    };
  }

  public cleanup(): void {
    // Clear all timers
    this.taskTimers.forEach(timer => clearTimeout(timer));
    this.taskTimers.clear();

    // Clear tasks
    this.tasks.clear();

    // Clear history
    this.executionHistory = [];

    logger.info('Background task manager cleaned up');
  }
}

export const backgroundTaskManager = BackgroundTaskManagerService.getInstance();
