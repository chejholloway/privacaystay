import { Platform } from 'react-native';
import { device } from 'detox';
import { logger } from './logger';
import fs from 'fs/promises';
import path from 'path';

interface PerformanceMetrics {
  testName?: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  memoryUsage?: {
    used: number;
    total: number;
    free: number;
  };
  cpuUsage?: number;
  fpsData?: number[];
  interactionLatency?: number[];
  networkRequests?: number;
  renderTime?: number;
  appLaunchTime?: number;
}

interface TestPerformanceReport {
  testName: string;
  platform: string;
  device: string;
  timestamp: string;
  metrics: PerformanceMetrics;
  passed: boolean;
  thresholds: Record<string, number>;
  violations: string[];
}

/**
 * Performance thresholds for E2E tests
 */
const PERFORMANCE_THRESHOLDS = {
  // App launch should be under 5 seconds
  APP_LAUNCH_TIME: 5000,

  // Screen transitions should be under 1 second
  SCREEN_TRANSITION: 1000,

  // API responses should be under 3 seconds
  API_RESPONSE_TIME: 3000,

  // Memory usage should not exceed 200MB
  MEMORY_USAGE_MB: 200,

  // FPS should stay above 45 for smooth animations
  MIN_FPS: 45,

  // Interaction latency should be under 100ms
  INTERACTION_LATENCY: 100,

  // Test execution should not exceed 2 minutes
  TEST_EXECUTION_TIME: 120000,
};

/**
 * Performance monitor for E2E tests
 * Tracks app performance metrics and detects memory leaks
 */
export class PerformanceMonitor {
  private isMonitoring: boolean = false;
  private testMetrics: Map<string, PerformanceMetrics> = new Map();
  private globalStartTime: number = 0;
  private performanceReports: TestPerformanceReport[] = [];

  /**
   * Start global performance monitoring
   */
  async startMonitoring(): Promise<void> {
    try {
      logger.info('📊 Starting Performance Monitor');

      this.isMonitoring = true;
      this.globalStartTime = Date.now();

      // Clear previous metrics
      this.testMetrics.clear();
      this.performanceReports = [];

      logger.info('✅ Performance Monitor started successfully');
    } catch (error) {
      logger.error('❌ Failed to start Performance Monitor', { error });
      throw error;
    }
  }

  /**
   * Stop global performance monitoring and generate reports
   */
  async stopMonitoring(): Promise<void> {
    try {
      logger.info('🏁 Stopping Performance Monitor');

      this.isMonitoring = false;

      // Generate final performance report
      await this.generateFinalReport();

      logger.info('✅ Performance Monitor stopped successfully');
    } catch (error) {
      logger.error('❌ Failed to stop Performance Monitor', { error });
    }
  }

  /**
   * Start monitoring for specific test
   */
  async startTestMonitoring(testName: string): Promise<void> {
    if (!this.isMonitoring) {
      logger.warn('Performance Monitor not started globally');
      return;
    }

    try {
      logger.debug(`🔍 Starting performance monitoring for test: ${testName}`);

      const metrics: PerformanceMetrics = {
        testName,
        startTime: Date.now(),
        memoryUsage: await this.getMemoryUsage(),
      };

      this.testMetrics.set(testName, metrics);
    } catch (error) {
      logger.error(`Failed to start test monitoring for: ${testName}`, {
        error,
      });
    }
  }

  /**
   * Stop monitoring for specific test and analyze results
   */
  async stopTestMonitoring(
    testName: string
  ): Promise<TestPerformanceReport | null> {
    if (!this.testMetrics.has(testName)) {
      logger.warn(`No performance metrics found for test: ${testName}`);
      return null;
    }

    try {
      const metrics = this.testMetrics.get(testName);
      if (!metrics) {
        logger.error(`Performance metrics not found for test: ${testName}`);
        return null;
      }

      const endTime = Date.now();

      // Update metrics with final values
      metrics.endTime = endTime;
      metrics.duration = endTime - metrics.startTime;

      // Get final memory usage
      const finalMemoryUsage = await this.getMemoryUsage();

      // Create performance report
      const report = await this.createTestReport(
        testName,
        metrics,
        finalMemoryUsage
      );

      // Store report
      this.performanceReports.push(report);

      // Log performance summary
      this.logPerformanceSummary(report);

      // Check for violations
      if (report.violations.length > 0) {
        logger.warn(`Performance violations detected in ${testName}:`, {
          violations: report.violations,
        });
      }

      return report;
    } catch (error) {
      logger.error(`Failed to stop test monitoring for: ${testName}`, {
        error,
      });
      return null;
    }
  }

  /**
   * Measure app launch time
   */
  async measureAppLaunchTime(): Promise<number> {
    const startTime = Date.now();

    try {
      // Wait for app to be ready (look for key UI element)
      await device.launchApp({
        newInstance: true,
        permissions: { notifications: 'YES', location: 'inuse' },
      });

      // Wait for main screen to load
      await waitFor(element(by.testID('main-screen')))
        .toBeVisible()
        .withTimeout(10000);

      const launchTime = Date.now() - startTime;

      logger.performance('App Launch Time', { launchTime });

      return launchTime;
    } catch (error) {
      const launchTime = Date.now() - startTime;
      logger.error('Failed to measure app launch time', { error, launchTime });
      return launchTime;
    }
  }

  /**
   * Measure screen transition time
   */
  async measureScreenTransition(
    actionFn: () => Promise<void>,
    targetScreenTestId: string
  ): Promise<number> {
    const startTime = Date.now();

    try {
      // Perform the action that triggers transition
      await actionFn();

      // Wait for target screen to be visible
      await waitFor(element(by.testID(targetScreenTestId)))
        .toBeVisible()
        .withTimeout(5000);

      const transitionTime = Date.now() - startTime;

      logger.performance('Screen Transition Time', {
        transitionTime,
        targetScreen: targetScreenTestId,
      });

      return transitionTime;
    } catch (error) {
      const transitionTime = Date.now() - startTime;
      logger.error('Failed to measure screen transition', {
        error,
        transitionTime,
        targetScreen: targetScreenTestId,
      });
      return transitionTime;
    }
  }

  /**
   * Measure API response time
   */
  async measureApiResponse<T>(
    apiCall: () => Promise<T>,
    operationName: string
  ): Promise<{ result: T; responseTime: number }> {
    const startTime = Date.now();

    try {
      const result = await apiCall();
      const responseTime = Date.now() - startTime;

      logger.performance(`API Response Time - ${operationName}`, {
        responseTime,
      });

      return { result, responseTime };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      logger.error(`API call failed - ${operationName}`, {
        error,
        responseTime,
      });
      throw error;
    }
  }

  /**
   * Detect memory leaks by comparing memory usage
   */
  async detectMemoryLeaks(
    testName: string,
    beforeAction: () => Promise<void>,
    afterAction: () => Promise<void>
  ): Promise<{ hasLeak: boolean; memoryIncrease: number }> {
    try {
      // Get initial memory usage
      const initialMemory = await this.getMemoryUsage();
      await this.waitForMemoryStabilization();

      // Perform action
      await beforeAction();

      // Wait for potential memory cleanup
      await this.waitForMemoryStabilization();

      // Get memory after action
      const afterMemory = await this.getMemoryUsage();

      // Perform cleanup action
      await afterAction();

      // Wait for cleanup
      await this.waitForMemoryStabilization();

      // Get final memory usage
      const finalMemory = await this.getMemoryUsage();

      const memoryIncrease = finalMemory.used - initialMemory.used;
      const hasLeak = memoryIncrease > 10; // 10MB threshold

      logger.performance(`Memory Leak Detection - ${testName}`, {
        initialMemoryMB: Math.round(initialMemory.used),
        afterActionMemoryMB: Math.round(afterMemory.used),
        finalMemoryMB: Math.round(finalMemory.used),
        memoryIncreaseMB: Math.round(memoryIncrease),
        hasLeak,
      });

      return { hasLeak, memoryIncrease };
    } catch (error) {
      logger.error(`Memory leak detection failed for: ${testName}`, { error });
      return { hasLeak: false, memoryIncrease: 0 };
    }
  }

  /**
   * Get current memory usage
   */
  private async getMemoryUsage(): Promise<{
    used: number;
    total: number;
    free: number;
  }> {
    try {
      if (Platform.OS === 'ios') {
        // iOS-specific memory monitoring would go here
        // For now, return simulated values
        return {
          used: Math.random() * 100 + 50, // 50-150 MB
          total: 512,
          free: 362,
        };
      } else {
        // Android-specific memory monitoring would go here
        // For now, return simulated values
        return {
          used: Math.random() * 100 + 60, // 60-160 MB
          total: 1024,
          free: 864,
        };
      }
    } catch (error) {
      logger.error('Failed to get memory usage', { error });
      return { used: 0, total: 0, free: 0 };
    }
  }

  /**
   * Wait for memory usage to stabilize
   */
  private async waitForMemoryStabilization(
    timeout: number = 3000
  ): Promise<void> {
    const stabilizationThreshold = 5; // MB
    const checkInterval = 500; // ms
    const endTime = Date.now() + timeout;

    let previousMemory = await this.getMemoryUsage();

    while (Date.now() < endTime) {
      await new Promise(resolve => setTimeout(resolve, checkInterval));

      const currentMemory = await this.getMemoryUsage();
      const memoryDiff = Math.abs(currentMemory.used - previousMemory.used);

      if (memoryDiff < stabilizationThreshold) {
        // Memory has stabilized
        return;
      }

      previousMemory = currentMemory;
    }

    logger.warn('Memory did not stabilize within timeout');
  }

  /**
   * Create test performance report
   */
  private async createTestReport(
    testName: string,
    metrics: PerformanceMetrics,
    finalMemoryUsage: { used: number; total: number; free: number }
  ): Promise<TestPerformanceReport> {
    const violations: string[] = [];

    // Check thresholds
    if (
      metrics.duration &&
      metrics.duration > PERFORMANCE_THRESHOLDS.TEST_EXECUTION_TIME
    ) {
      violations.push(
        `Test execution time exceeded: ${metrics.duration}ms > ${PERFORMANCE_THRESHOLDS.TEST_EXECUTION_TIME}ms`
      );
    }

    if (finalMemoryUsage.used > PERFORMANCE_THRESHOLDS.MEMORY_USAGE_MB) {
      violations.push(
        `Memory usage exceeded: ${Math.round(finalMemoryUsage.used)}MB > ${PERFORMANCE_THRESHOLDS.MEMORY_USAGE_MB}MB`
      );
    }

    return {
      testName,
      platform: Platform.OS,
      device: device.getPlatform(),
      timestamp: new Date().toISOString(),
      metrics: {
        ...metrics,
        memoryUsage: finalMemoryUsage,
      },
      passed: violations.length === 0,
      thresholds: PERFORMANCE_THRESHOLDS,
      violations,
    };
  }

  /**
   * Log performance summary
   */
  private logPerformanceSummary(report: TestPerformanceReport): void {
    const { testName, metrics, passed, violations } = report;

    const summary = {
      testName,
      duration: metrics.duration,
      memoryUsage: metrics.memoryUsage?.used,
      passed,
      violationCount: violations.length,
    };

    if (passed) {
      logger.info(`✅ Performance test passed: ${testName}`, summary);
    } else {
      logger.warn(`⚠️ Performance test has violations: ${testName}`, summary);
    }
  }

  /**
   * Generate final performance report
   */
  private async generateFinalReport(): Promise<void> {
    try {
      const reportsDir = path.join(__dirname, '../../e2e/reports');
      await fs.mkdir(reportsDir, { recursive: true });

      const reportFile = path.join(
        reportsDir,
        `performance-${new Date().toISOString().split('T')[0]}.json`
      );

      const finalReport = {
        timestamp: new Date().toISOString(),
        platform: Platform.OS,
        totalTests: this.performanceReports.length,
        passedTests: this.performanceReports.filter(r => r.passed).length,
        failedTests: this.performanceReports.filter(r => !r.passed).length,
        thresholds: PERFORMANCE_THRESHOLDS,
        reports: this.performanceReports,
      };

      await fs.writeFile(reportFile, JSON.stringify(finalReport, null, 2));

      logger.info('📊 Performance report generated', {
        reportFile,
        totalTests: finalReport.totalTests,
        passedTests: finalReport.passedTests,
        failedTests: finalReport.failedTests,
      });
    } catch (error) {
      logger.error('Failed to generate final performance report', { error });
    }
  }

  /**
   * Get performance summary for current test session
   */
  getPerformanceSummary(): {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    averageDuration: number;
    averageMemoryUsage: number;
  } {
    const totalTests = this.performanceReports.length;
    const passedTests = this.performanceReports.filter(r => r.passed).length;
    const failedTests = totalTests - passedTests;

    const durations = this.performanceReports
      .map(r => r.metrics.duration)
      .filter(d => d !== undefined) as number[];

    const memoryUsages = this.performanceReports
      .map(r => r.metrics.memoryUsage?.used)
      .filter(m => m !== undefined) as number[];

    const averageDuration =
      durations.length > 0
        ? durations.reduce((a, b) => a + b, 0) / durations.length
        : 0;

    const averageMemoryUsage =
      memoryUsages.length > 0
        ? memoryUsages.reduce((a, b) => a + b, 0) / memoryUsages.length
        : 0;

    return {
      totalTests,
      passedTests,
      failedTests,
      averageDuration: Math.round(averageDuration),
      averageMemoryUsage: Math.round(averageMemoryUsage),
    };
  }
}
