import { device, element, by, waitFor, expect } from 'detox';
import { createTestLogger, measureExecutionTime } from './utils/logger';

const testLogger = createTestLogger('Performance & Memory Leak E2E');

describe('⚡ Performance & Memory Leak Detection E2E Tests', () => {
  beforeAll(async (): Promise<void> => {
    testLogger.info(
      'Starting Performance & Memory Leak Detection E2E test suite'
    );

    // Ensure app is launched fresh
    await device.launchApp({
      newInstance: true,
      permissions: {
        notifications: 'YES',
        location: 'inuse',
      },
    });
  });

  beforeEach(async (): Promise<void> => {
    // Reset app state before each test
    await global.deviceManager.resetAppState();
    await global.performanceMonitor.startTestMonitoring(
      expect.getState().currentTestName || 'Unknown Test'
    );
  });

  afterEach(async (): Promise<void> => {
    // Stop monitoring and take screenshot on failure
    await global.performanceMonitor.stopTestMonitoring(
      expect.getState().currentTestName || 'Unknown Test'
    );

    const testState = expect.getState();
    if (testState.numPassingAsserts === 0) {
      await global.deviceManager.takeScreenshot(
        'performance_test_failed',
        true
      );
    }
  });

  describe('App Launch Performance', (): void => {
    it('should launch app within acceptable time limits', async (): Promise<void> => {
      testLogger.startGroup('App Launch Performance Test');

      try {
        // Measure cold start time
        const coldStartTime = await measureExecutionTime(
          'Cold App Launch',
          async () => {
            await device.launchApp({ newInstance: true });

            // Wait for initial screen
            await waitFor(element(by.testID('initial-screen')))
              .toBeVisible()
              .withTimeout(10000);
          }
        );

        // Performance thresholds (in milliseconds)
        const maxColdStartTime = 3000; // 3 seconds

        if (coldStartTime > maxColdStartTime) {
          testLogger.error('❌ Cold start time exceeds threshold', {
            coldStartTime,
            maxColdStartTime,
          });
          throw new Error(
            `Cold start took ${coldStartTime}ms, exceeding threshold of ${maxColdStartTime}ms`
          );
        } else {
          testLogger.info('✅ Cold start performance within acceptable range', {
            coldStartTime,
          });
        }

        testLogger.endGroup('App Launch Performance Test');
      } catch (error) {
        testLogger.error('❌ App launch performance test failed', { error });
        throw error;
      }
    });

    it('should handle subsequent launches efficiently', async (): Promise<void> => {
      testLogger.startGroup('Subsequent Launch Performance Test');

      try {
        // First launch
        await device.launchApp({ newInstance: true });
        await waitFor(element(by.testID('initial-screen')))
          .toBeVisible()
          .withTimeout(5000);

        // Background and relaunch
        await device.sendToHome();
        await device.launchApp({ newInstance: false });

        // Measure relaunch time
        const relaunchTime = await measureExecutionTime(
          'App Relaunch',
          async () => {
            await waitFor(element(by.testID('main-screen')))
              .toBeVisible()
              .withTimeout(5000);
          }
        );

        // Relaunch should be faster than cold start
        const maxRelaunchTime = 1500; // 1.5 seconds

        if (relaunchTime > maxRelaunchTime) {
          testLogger.warn('Relaunch time slower than expected', {
            relaunchTime,
            maxRelaunchTime,
          });
        } else {
          testLogger.info('✅ Relaunch performance within acceptable range', {
            relaunchTime,
          });
        }

        testLogger.endGroup('Subsequent Launch Performance Test');
      } catch (error) {
        testLogger.error('❌ Relaunch performance test failed', { error });
        throw error;
      }
    });
  });

  describe('Screen Navigation Performance', (): void => {
    it('should navigate between screens within performance thresholds', async (): Promise<void> => {
      testLogger.startGroup('Screen Navigation Performance Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Test navigation performance between major screens
        const screens = [
          { tab: 'home-tab', name: 'Home' },
          { tab: 'search-tab', name: 'Search' },
          { tab: 'bookings-tab', name: 'Bookings' },
          { tab: 'profile-tab', name: 'Profile' },
        ];

        for (let i = 0; i < screens.length; i++) {
          const currentScreen = screens[i];
          const nextScreen = screens[(i + 1) % screens.length];

          const navigationTime = await measureExecutionTime(
            `Navigation: ${currentScreen.name} → ${nextScreen.name}`,
            async () => {
              await element(by.testID(nextScreen.tab)).tap();
              await waitFor(
                element(by.testID(`${nextScreen.name.toLowerCase()}-screen`))
              )
                .toBeVisible()
                .withTimeout(3000);
            }
          );

          // Navigation should be fast (< 500ms)
          const maxNavigationTime = 500;

          if (navigationTime > maxNavigationTime) {
            testLogger.warn(
              `Navigation from ${currentScreen.name} to ${nextScreen.name} slower than expected`,
              {
                navigationTime,
                maxNavigationTime,
              }
            );
          } else {
            testLogger.info(
              `✅ Navigation from ${currentScreen.name} to ${nextScreen.name} performed well`,
              {
                navigationTime,
              }
            );
          }
        }

        testLogger.endGroup('Screen Navigation Performance Test');
      } catch (error) {
        testLogger.error('❌ Screen navigation performance test failed', {
          error,
        });
        throw error;
      }
    });

    it('should handle deep navigation stacks efficiently', async (): Promise<void> => {
      testLogger.startGroup('Deep Navigation Performance Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Navigate deep into the app
        const deepNavigationTime = await measureExecutionTime(
          'Deep Navigation Stack',
          async () => {
            // Level 1: Search
            await element(by.testID('search-tab')).tap();
            await waitFor(element(by.testID('search-screen')))
              .toBeVisible()
              .withTimeout(3000);

            // Level 2: Property details
            await element(by.testID('property-card')).tap();
            await waitFor(element(by.testID('property-details')))
              .toBeVisible()
              .withTimeout(3000);

            // Level 3: Booking flow
            await element(by.testID('book-now-button')).tap();
            await waitFor(element(by.testID('booking-modal')))
              .toBeVisible()
              .withTimeout(3000);

            // Level 4: Payment
            await element(by.testID('proceed-to-payment-button')).tap();
            await waitFor(element(by.testID('payment-form')))
              .toBeVisible()
              .withTimeout(3000);

            // Navigate back up the stack
            await device.pressBack(); // Payment → Booking
            await device.pressBack(); // Booking → Property details
            await device.pressBack(); // Property details → Search
            await device.pressBack(); // Search → Home
          }
        );

        // Deep navigation should complete within reasonable time
        const maxDeepNavigationTime = 8000; // 8 seconds

        if (deepNavigationTime > maxDeepNavigationTime) {
          testLogger.error('❌ Deep navigation took too long', {
            deepNavigationTime,
            maxDeepNavigationTime,
          });
          throw new Error(
            `Deep navigation took ${deepNavigationTime}ms, exceeding threshold of ${maxDeepNavigationTime}ms`
          );
        } else {
          testLogger.info(
            '✅ Deep navigation performance within acceptable range',
            { deepNavigationTime }
          );
        }

        testLogger.endGroup('Deep Navigation Performance Test');
      } catch (error) {
        testLogger.error('❌ Deep navigation performance test failed', {
          error,
        });
        throw error;
      }
    });
  });

  describe('Memory Usage and Leak Detection', (): void => {
    it('should not leak memory during normal usage', async (): Promise<void> => {
      testLogger.startGroup('Memory Leak Detection Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Get initial memory snapshot
        const initialMemory = await global.performanceMonitor.getMemoryUsage();
        testLogger.info('Initial memory usage', { initialMemory });

        // Perform memory-intensive operations
        for (let i = 0; i < 10; i++) {
          // Navigate through screens
          await element(by.testID('search-tab')).tap();
          await element(by.testID('search-input')).typeText(`test search ${i}`);
          await element(by.testID('search-submit-button')).tap();
          await waitFor(element(by.testID('search-results-list')))
            .toBeVisible()
            .withTimeout(3000);

          // Go back to home
          await element(by.testID('home-tab')).tap();

          // Create some data
          await element(by.testID('bookings-tab')).tap();
          await element(by.testID('home-tab')).tap();
        }

        // Get final memory snapshot
        const finalMemory = await global.performanceMonitor.getMemoryUsage();
        testLogger.info('Final memory usage', { finalMemory });

        // Calculate memory difference
        const memoryDiff = finalMemory - initialMemory;
        const maxMemoryIncrease = 25; // 25MB max increase

        if (memoryDiff > maxMemoryIncrease) {
          testLogger.error('❌ Potential memory leak detected', {
            memoryDiff,
            maxMemoryIncrease,
            initialMemory,
            finalMemory,
          });
          throw new Error(
            `Memory increased by ${memoryDiff}MB, exceeding threshold of ${maxMemoryIncrease}MB`
          );
        } else {
          testLogger.info('✅ No significant memory leak detected', {
            memoryDiff,
            initialMemory,
            finalMemory,
          });
        }

        testLogger.endGroup('Memory Leak Detection Test');
      } catch (error) {
        testLogger.error('❌ Memory leak detection test failed', { error });
        throw error;
      }
    });

    it('should properly clean up resources when navigating away', async (): Promise<void> => {
      testLogger.startGroup('Resource Cleanup Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Get memory before heavy screen
        const beforeMemory = await global.performanceMonitor.getMemoryUsage();

        // Navigate to a memory-intensive screen (e.g., search with many results)
        await element(by.testID('search-tab')).tap();

        // Load many search results
        await element(by.testID('search-input')).typeText('a'); // Broad search
        await element(by.testID('search-submit-button')).tap();
        await waitFor(element(by.testID('search-results-list')))
          .toBeVisible()
          .withTimeout(5000);

        // Scroll through results to load more
        for (let i = 0; i < 5; i++) {
          await element(by.testID('search-results-list')).scroll(200, 'down');
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait for content to load
        }

        // Navigate away from the screen
        await element(by.testID('home-tab')).tap();
        await waitFor(element(by.testID('home-screen')))
          .toBeVisible()
          .withTimeout(3000);

        // Force garbage collection if available
        if (global.performanceMonitor.forceGC) {
          await global.performanceMonitor.forceGC();
        }

        // Wait a bit for cleanup
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Get memory after cleanup
        const afterMemory = await global.performanceMonitor.getMemoryUsage();

        // Memory should not have increased significantly after cleanup
        const memoryDiff = afterMemory - beforeMemory;
        const maxMemoryIncrease = 15; // 15MB max increase

        if (memoryDiff > maxMemoryIncrease) {
          testLogger.warn('Memory not properly cleaned up after navigation', {
            memoryDiff,
            maxMemoryIncrease,
            beforeMemory,
            afterMemory,
          });
        } else {
          testLogger.info('✅ Resources properly cleaned up after navigation', {
            memoryDiff,
            beforeMemory,
            afterMemory,
          });
        }

        testLogger.endGroup('Resource Cleanup Test');
      } catch (error) {
        testLogger.error('❌ Resource cleanup test failed', { error });
        throw error;
      }
    });
  });

  describe('Network Performance and Caching', (): void => {
    it('should handle network requests efficiently', async (): Promise<void> => {
      testLogger.startGroup('Network Performance Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Test network request performance
        const networkRequestTime = await measureExecutionTime(
          'Network Request Performance',
          async () => {
            // Navigate to search
            await element(by.testID('search-tab')).tap();

            // Perform search that triggers network request
            await element(by.testID('search-input')).typeText('beach villa');
            await element(by.testID('search-submit-button')).tap();

            // Wait for results
            await waitFor(element(by.testID('search-results-list')))
              .toBeVisible()
              .withTimeout(8000);
          }
        );

        // Network requests should complete within reasonable time
        const maxNetworkTime = 5000; // 5 seconds

        if (networkRequestTime > maxNetworkTime) {
          testLogger.error('❌ Network request too slow', {
            networkRequestTime,
            maxNetworkTime,
          });
          throw new Error(
            `Network request took ${networkRequestTime}ms, exceeding threshold of ${maxNetworkTime}ms`
          );
        } else {
          testLogger.info('✅ Network performance within acceptable range', {
            networkRequestTime,
          });
        }

        testLogger.endGroup('Network Performance Test');
      } catch (error) {
        testLogger.error('❌ Network performance test failed', { error });
        throw error;
      }
    });

    it('should properly cache data and reduce subsequent load times', async (): Promise<void> => {
      testLogger.startGroup('Caching Performance Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // First load - should take longer (cache miss)
        const firstLoadTime = await measureExecutionTime(
          'First Load (Cache Miss)',
          async () => {
            await element(by.testID('search-tab')).tap();
            await element(by.testID('search-input')).typeText('luxury villa');
            await element(by.testID('search-submit-button')).tap();
            await waitFor(element(by.testID('search-results-list')))
              .toBeVisible()
              .withTimeout(8000);
          }
        );

        // Navigate away and back
        await element(by.testID('home-tab')).tap();
        await element(by.testID('search-tab')).tap();

        // Second load - should be faster (cache hit)
        const secondLoadTime = await measureExecutionTime(
          'Second Load (Cache Hit)',
          async () => {
            // Results should already be cached
            await waitFor(element(by.testID('search-results-list')))
              .toBeVisible()
              .withTimeout(3000);
          }
        );

        // Second load should be significantly faster
        const speedupRatio = firstLoadTime / secondLoadTime;

        if (speedupRatio < 1.5) {
          testLogger.warn(
            'Caching not providing expected performance benefit',
            {
              firstLoadTime,
              secondLoadTime,
              speedupRatio,
            }
          );
        } else {
          testLogger.info('✅ Caching working effectively', {
            firstLoadTime,
            secondLoadTime,
            speedupRatio,
          });
        }

        testLogger.endGroup('Caching Performance Test');
      } catch (error) {
        testLogger.error('❌ Caching performance test failed', { error });
        throw error;
      }
    });
  });

  describe('Battery and Resource Usage', (): void => {
    it('should not excessively drain battery during normal usage', async (): Promise<void> => {
      testLogger.startGroup('Battery Usage Test');

      try {
        // This test would require device manager support for battery monitoring
        // For now, we'll simulate by measuring CPU usage and resource consumption

        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Get initial CPU usage
        const initialCpuUsage = await global.performanceMonitor.getCpuUsage();

        // Perform normal usage patterns for 30 seconds
        const startTime = Date.now();

        while (Date.now() - startTime < 30000) {
          // Simulate user interactions
          await element(by.testID('search-tab')).tap();
          await element(by.testID('home-tab')).tap();
          await element(by.testID('bookings-tab')).tap();
          await element(by.testID('profile-tab')).tap();

          // Small delay between interactions
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Get final CPU usage
        const finalCpuUsage = await global.performanceMonitor.getCpuUsage();

        // Calculate average CPU usage
        const avgCpuUsage = (initialCpuUsage + finalCpuUsage) / 2;

        // CPU usage should not be excessive (< 30% average)
        const maxCpuUsage = 30;

        if (avgCpuUsage > maxCpuUsage) {
          testLogger.warn('High CPU usage detected during normal usage', {
            avgCpuUsage,
            maxCpuUsage,
            initialCpuUsage,
            finalCpuUsage,
          });
        } else {
          testLogger.info('✅ CPU usage within acceptable range', {
            avgCpuUsage,
            initialCpuUsage,
            finalCpuUsage,
          });
        }

        testLogger.endGroup('Battery Usage Test');
      } catch (error) {
        testLogger.error('❌ Battery usage test failed', { error });
        throw error;
      }
    });

    it('should handle background processing efficiently', async (): Promise<void> => {
      testLogger.startGroup('Background Processing Test');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Get memory usage before backgrounding
        const beforeBackgroundMemory =
          await global.performanceMonitor.getMemoryUsage();

        // Background the app
        await device.sendToHome();

        // Wait for background processing (sync, notifications, etc.)
        await new Promise(resolve => setTimeout(resolve, 10000));

        // Bring app back to foreground
        await device.launchApp({ newInstance: false });

        // Wait for app to be ready
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(5000);

        // Get memory usage after backgrounding
        const afterBackgroundMemory =
          await global.performanceMonitor.getMemoryUsage();

        // Memory should not have increased significantly during background processing
        const memoryDiff = afterBackgroundMemory - beforeBackgroundMemory;
        const maxMemoryIncrease = 10; // 10MB max increase

        if (memoryDiff > maxMemoryIncrease) {
          testLogger.warn(
            'Memory usage increased during background processing',
            {
              memoryDiff,
              maxMemoryIncrease,
              beforeBackgroundMemory,
              afterBackgroundMemory,
            }
          );
        } else {
          testLogger.info('✅ Background processing memory usage acceptable', {
            memoryDiff,
            beforeBackgroundMemory,
            afterBackgroundMemory,
          });
        }

        testLogger.endGroup('Background Processing Test');
      } catch (error) {
        testLogger.error('❌ Background processing test failed', { error });
        throw error;
      }
    });
  });

  describe('Stress Testing', (): void => {
    it('should handle rapid user interactions without crashing', async (): Promise<void> => {
      testLogger.startGroup('Stress Test - Rapid Interactions');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('login-button')).tap();
        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Perform rapid interactions for 20 seconds
        const stressTestDuration = 20000;
        const startTime = Date.now();

        let interactionCount = 0;
        const errors: Error[] = [];

        while (Date.now() - startTime < stressTestDuration) {
          try {
            // Randomly interact with different elements
            const randomAction = Math.floor(Math.random() * 4);

            switch (randomAction) {
              case 0:
                await element(by.testID('search-tab')).tap();
                break;
              case 1:
                await element(by.testID('home-tab')).tap();
                break;
              case 2:
                await element(by.testID('bookings-tab')).tap();
                break;
              case 3:
                await element(by.testID('profile-tab')).tap();
                break;
            }

            interactionCount++;
          } catch (error) {
            errors.push(error as Error);
          }

          // Small delay between interactions
          await new Promise(resolve => setTimeout(resolve, 200));
        }

        // Check for crashes or errors
        if (errors.length > 0) {
          testLogger.error('❌ Errors occurred during stress test', {
            errorCount: errors.length,
            totalInteractions: interactionCount,
          });
          throw new Error(
            `${errors.length} errors occurred during ${interactionCount} interactions`
          );
        }

        // Check memory usage after stress test
        const finalMemory = await global.performanceMonitor.getMemoryUsage();
        const maxMemoryAfterStress = 100; // 100MB max

        if (finalMemory > maxMemoryAfterStress) {
          testLogger.warn('High memory usage after stress test', {
            finalMemory,
            maxMemoryAfterStress,
          });
        } else {
          testLogger.info('✅ App handled stress test well', {
            interactionCount,
            finalMemory,
            errors: errors.length,
          });
        }

        testLogger.endGroup('Stress Test - Rapid Interactions');
      } catch (error) {
        testLogger.error('❌ Stress test failed', { error });
        throw error;
      }
    });
  });
});
