import { beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
// import { device } from 'detox'; // Not used in this file
import { logger } from './utils/logger';
import { TestDataManager } from './utils/test-data-manager';
import { PerformanceMonitor } from './utils/performance-monitor';
import { DeviceManager } from './utils/device-manager';

declare global {
  const testDataManager: TestDataManager;
  const performanceMonitor: PerformanceMonitor;
  const deviceManager: DeviceManager;
}

/**
 * Global test setup for E2E tests
 * Initializes logging, test data, and device management utilities
 */
beforeAll(async (): Promise<void> => {
  logger.info('🚀 Starting E2E Test Suite Setup');

  try {
    // Initialize global utilities
    global.testDataManager = new TestDataManager();
    global.performanceMonitor = new PerformanceMonitor();
    global.deviceManager = new DeviceManager();

    // Setup test data
    await global.testDataManager.initialize();

    // Configure device for testing
    await global.deviceManager.setupDevice();

    // Start performance monitoring
    await global.performanceMonitor.startMonitoring();

    logger.info('✅ E2E Test Suite Setup Complete');
  } catch (error) {
    logger.error('❌ E2E Test Suite Setup Failed', { error });
    throw error;
  }
}, 300000); // 5 minute timeout for setup

/**
 * Global test teardown
 */
afterAll(async (): Promise<void> => {
  logger.info('🏁 Starting E2E Test Suite Teardown');

  try {
    // Stop performance monitoring and save reports
    await global.performanceMonitor.stopMonitoring();

    // Clean up test data
    await global.testDataManager.cleanup();

    // Reset device state
    await global.deviceManager.resetDevice();

    logger.info('✅ E2E Test Suite Teardown Complete');
  } catch (error) {
    logger.error('❌ E2E Test Suite Teardown Failed', { error });
  }
});

/**
 * Before each test setup
 */
beforeEach(async (): Promise<void> => {
  const testName = expect.getState().currentTestName || 'Unknown Test';
  logger.info(`🧪 Starting test: ${testName}`);

  try {
    // Start test-specific performance monitoring
    await global.performanceMonitor.startTestMonitoring(testName);

    // Ensure app is in clean state
    await global.deviceManager.resetAppState();
  } catch (error) {
    logger.error(`❌ Test setup failed for: ${testName}`, { error });
    throw error;
  }
});

/**
 * After each test cleanup
 */
afterEach(async (): Promise<void> => {
  const testName = expect.getState().currentTestName || 'Unknown Test';
  const testResult =
    expect.getState().numPassingAsserts > 0 ? 'PASSED' : 'FAILED';

  try {
    // Stop test-specific performance monitoring
    await global.performanceMonitor.stopTestMonitoring(testName);

    // Take screenshot if test failed
    if (testResult === 'FAILED') {
      await global.deviceManager.takeScreenshot(testName);
    }

    // Clean up test-specific data
    await global.testDataManager.cleanupTestData(testName);

    logger.info(`🏁 Test completed: ${testName} - ${testResult}`);
  } catch (error) {
    logger.error(`❌ Test cleanup failed for: ${testName}`, { error });
  }
});

// Configure Jest timeout
jest.setTimeout(120000); // 2 minutes per test

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection in E2E tests', {
    reason: String(reason),
    promise: String(promise),
  });
});

process.on('uncaughtException', error => {
  logger.error('Uncaught Exception in E2E tests', { error });
});

export {};
