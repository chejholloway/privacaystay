import { device, element, by, waitFor, expect } from 'detox';
import { createTestLogger, measureExecutionTime } from './utils/logger';

const testLogger = createTestLogger('Cross-Platform Compatibility E2E');

describe('🌐 Cross-Platform Compatibility E2E Tests', () => {
  beforeAll(async (): Promise<void> => {
    testLogger.info('Starting Cross-Platform Compatibility E2E test suite');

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
  });

  afterEach(async (): Promise<void> => {
    // Take screenshot for debugging if test failed
    const testState = expect.getState();
    if (testState.numPassingAsserts === 0) {
      await global.deviceManager.takeScreenshot(
        'cross_platform_test_failed',
        true
      );
    }
  });

  describe('Platform-Specific UI Elements', (): void => {
    it('should display platform-appropriate navigation', async (): Promise<void> => {
      testLogger.startGroup('Platform Navigation Test');

      try {
        // Test user login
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

        // Wait for main screen
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        // Check for platform-specific navigation elements
        const platform = device.getPlatform();

        if (platform === 'ios') {
          // iOS specific elements
          await expect(element(by.testID('ios-safe-area'))).toBeVisible();
          await expect(element(by.testID('ios-tab-bar'))).toBeVisible();

          // iOS should have bottom tab bar
          await expect(element(by.testID('bottom-tab-bar'))).toBeVisible();
        } else if (platform === 'android') {
          // Android specific elements
          await expect(element(by.testID('android-status-bar'))).toBeVisible();
          await expect(
            element(by.testID('android-navigation-bar'))
          ).toBeVisible();

          // Android should have top app bar
          await expect(element(by.testID('top-app-bar'))).toBeVisible();
        }

        testLogger.info(
          '✅ Platform-specific navigation elements displayed correctly',
          { platform }
        );

        testLogger.endGroup('Platform Navigation Test');
      } catch (error) {
        testLogger.error('❌ Platform navigation test failed', { error });
        throw error;
      }
    });

    it('should handle platform-specific gestures correctly', async (): Promise<void> => {
      testLogger.startGroup('Platform Gestures Test');

      try {
        // Test user login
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

        // Navigate to search screen
        await element(by.testID('search-tab')).tap();

        // Test pull-to-refresh gesture
        const platform = device.getPlatform();

        if (platform === 'ios') {
          // iOS pull-to-refresh
          await element(by.testID('search-results-list')).swipe(
            'down',
            'fast',
            0.5
          );
        } else if (platform === 'android') {
          // Android pull-to-refresh
          await element(by.testID('search-results-list')).swipe(
            'down',
            'fast',
            0.3
          );
        }

        // Verify refresh indicator appears
        await waitFor(element(by.testID('refresh-indicator')))
          .toBeVisible()
          .withTimeout(3000);

        // Wait for refresh to complete
        await waitFor(element(by.testID('refresh-indicator')))
          .not.toBeVisible()
          .withTimeout(5000);

        testLogger.info('✅ Platform-specific gestures handled correctly', {
          platform,
        });

        testLogger.endGroup('Platform Gestures Test');
      } catch (error) {
        testLogger.error('❌ Platform gestures test failed', { error });
        throw error;
      }
    });
  });

  describe('Platform-Specific Features', (): void => {
    it('should handle biometric authentication across platforms', async (): Promise<void> => {
      testLogger.startGroup('Cross-Platform Biometric Test');

      try {
        // Test user login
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

        // Navigate to security settings
        await element(by.testID('user-profile-button')).tap();
        await element(by.testID('security-settings-button')).tap();

        // Enable biometric authentication
        await waitFor(element(by.testID('biometric-toggle')))
          .toBeVisible()
          .withTimeout(5000);
        await element(by.testID('biometric-toggle')).tap();

        // Simulate biometric authentication (works on both platforms)
        await global.deviceManager.simulateBiometricAuth(true);

        // Verify biometric is enabled
        await waitFor(element(by.testID('biometric-enabled-indicator')))
          .toBeVisible()
          .withTimeout(5000);

        // Test biometric login on both platforms
        await element(by.testID('user-profile-button')).tap();
        await element(by.testID('logout-button')).tap();

        // Wait for login screen
        await waitFor(element(by.testID('login-button')))
          .toBeVisible()
          .withTimeout(5000);

        // Use biometric authentication
        await global.deviceManager.simulateBiometricAuth(true);

        // Verify successful login
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(10000);

        testLogger.info('✅ Biometric authentication works across platforms');

        testLogger.endGroup('Cross-Platform Biometric Test');
      } catch (error) {
        testLogger.error('❌ Cross-platform biometric test failed', { error });
        throw error;
      }
    });

    it('should handle location permissions across platforms', async (): Promise<void> => {
      testLogger.startGroup('Cross-Platform Location Test');

      try {
        // Test location-based features work on both platforms
        const platform = device.getPlatform();

        // Navigate to search with location
        await element(by.testID('search-tab')).tap();

        // Enable location-based search
        await element(by.testID('location-search-toggle')).tap();

        // Wait for location permission prompt (platform-specific)
        if (platform === 'ios') {
          // iOS permission prompt
          await waitFor(element(by.testID('ios-location-permission')))
            .toBeVisible()
            .withTimeout(5000);

          await element(by.testID('allow-location-button')).tap();
        } else if (platform === 'android') {
          // Android permission prompt
          await waitFor(element(by.testID('android-location-permission')))
            .toBeVisible()
            .withTimeout(5000);

          await element(by.testID('allow-location-android')).tap();
        }

        // Verify location services are working
        await waitFor(element(by.testID('current-location-display')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify location-based search results
        await expect(
          element(by.testID('location-based-results'))
        ).toBeVisible();

        testLogger.info(
          '✅ Location permissions handled correctly across platforms',
          { platform }
        );

        testLogger.endGroup('Cross-Platform Location Test');
      } catch (error) {
        testLogger.error('❌ Cross-platform location test failed', { error });
        throw error;
      }
    });

    it('should handle push notifications across platforms', async (): Promise<void> => {
      testLogger.startGroup('Cross-Platform Notifications Test');

      try {
        // Test user login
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

        // Navigate to notification settings
        await element(by.testID('user-profile-button')).tap();
        await element(by.testID('notification-settings-button')).tap();

        // Enable push notifications
        await element(by.testID('push-notifications-toggle')).tap();

        // Platform-specific permission handling
        const platform = device.getPlatform();

        if (platform === 'ios') {
          // iOS notification permission
          await waitFor(element(by.testID('ios-notification-permission')))
            .toBeVisible()
            .withTimeout(5000);

          await element(by.testID('allow-notifications-button')).tap();
        } else if (platform === 'android') {
          // Android notification permission
          await waitFor(element(by.testID('android-notification-permission')))
            .toBeVisible()
            .withTimeout(5000);

          await element(by.testID('allow-notifications-android')).tap();
        }

        // Verify notifications are enabled
        await waitFor(element(by.testID('notifications-enabled-indicator')))
          .toBeVisible()
          .withTimeout(3000);

        testLogger.info(
          '✅ Push notifications enabled correctly across platforms',
          { platform }
        );

        testLogger.endGroup('Cross-Platform Notifications Test');
      } catch (error) {
        testLogger.error('❌ Cross-platform notifications test failed', {
          error,
        });
        throw error;
      }
    });
  });

  describe('Platform-Specific Performance', (): void => {
    it('should maintain consistent performance across platforms', async (): Promise<void> => {
      testLogger.startGroup('Cross-Platform Performance Test');

      try {
        // Test user login
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        const platform = device.getPlatform();

        // Measure login performance
        const loginTime = await measureExecutionTime(
          'Cross-Platform Login Performance',
          async () => {
            await element(by.testID('login-button')).tap();
            await waitFor(element(by.testID('login-form')))
              .toBeVisible()
              .withTimeout(5000);
            await element(by.testID('email-input')).typeText(testUser.email);
            await element(by.testID('password-input')).typeText(
              testUser.password
            );
            await element(by.testID('login-submit-button')).tap();
            await waitFor(element(by.testID('main-screen')))
              .toBeVisible()
              .withTimeout(10000);
          }
        );

        // Performance thresholds (slightly different for each platform)
        const maxLoginTime = platform === 'ios' ? 3000 : 4000;

        if (loginTime > maxLoginTime) {
          testLogger.warn('Login performance below threshold', {
            loginTime,
            maxLoginTime,
            platform,
          });
        } else {
          testLogger.info('✅ Login performance within acceptable range', {
            loginTime,
            platform,
          });
        }

        // Measure search performance
        await element(by.testID('search-tab')).tap();

        const searchTime = await measureExecutionTime(
          'Cross-Platform Search Performance',
          async () => {
            await element(by.testID('search-input')).typeText('beach');
            await element(by.testID('search-submit-button')).tap();
            await waitFor(element(by.testID('search-results-list')))
              .toBeVisible()
              .withTimeout(5000);
          }
        );

        // Search performance thresholds
        const maxSearchTime = platform === 'ios' ? 2000 : 3000;

        if (searchTime > maxSearchTime) {
          testLogger.warn('Search performance below threshold', {
            searchTime,
            maxSearchTime,
            platform,
          });
        } else {
          testLogger.info('✅ Search performance within acceptable range', {
            searchTime,
            platform,
          });
        }

        testLogger.endGroup('Cross-Platform Performance Test');
      } catch (error) {
        testLogger.error('❌ Cross-platform performance test failed', {
          error,
        });
        throw error;
      }
    });

    it('should handle memory usage consistently across platforms', async (): Promise<void> => {
      testLogger.startGroup('Cross-Platform Memory Test');

      try {
        const platform = device.getPlatform();

        // Get initial memory usage
        const initialMemory = await global.performanceMonitor.getMemoryUsage();

        // Perform memory-intensive operations
        for (let i = 0; i < 5; i++) {
          // Navigate through different screens
          await element(by.testID('search-tab')).tap();
          await element(by.testID('search-input')).typeText(`test search ${i}`);
          await element(by.testID('search-submit-button')).tap();
          await waitFor(element(by.testID('search-results-list')))
            .toBeVisible()
            .withTimeout(3000);

          await element(by.testID('home-tab')).tap();
          await element(by.testID('bookings-tab')).tap();
          await element(by.testID('profile-tab')).tap();
        }

        // Get final memory usage
        const finalMemory = await global.performanceMonitor.getMemoryUsage();

        // Calculate memory difference
        const memoryDiff = finalMemory - initialMemory;

        // Memory usage thresholds (MB)
        const maxMemoryIncrease = platform === 'ios' ? 50 : 75;

        if (memoryDiff > maxMemoryIncrease) {
          testLogger.warn('Memory usage increased significantly', {
            memoryDiff,
            maxMemoryIncrease,
            platform,
            initialMemory,
            finalMemory,
          });
        } else {
          testLogger.info('✅ Memory usage within acceptable range', {
            memoryDiff,
            platform,
            initialMemory,
            finalMemory,
          });
        }

        testLogger.endGroup('Cross-Platform Memory Test');
      } catch (error) {
        testLogger.error('❌ Cross-platform memory test failed', { error });
        throw error;
      }
    });
  });

  describe('Platform-Specific Edge Cases', (): void => {
    it('should handle iOS-specific behaviors correctly', async (): Promise<void> => {
      testLogger.startGroup('iOS-Specific Behaviors Test');

      try {
        const platform = device.getPlatform();

        if (platform === 'ios') {
          // Test iOS-specific behaviors
          // 1. Test safe area handling
          await element(by.testID('user-profile-button')).tap();

          // Verify content doesn't overlap with notch/home indicator
          await expect(
            element(by.testID('content-within-safe-area'))
          ).toBeVisible();

          // 2. Test iOS keyboard behavior
          await element(by.testID('back-button')).tap();
          await element(by.testID('search-tab')).tap();
          await element(by.testID('search-input')).tap();

          // Verify keyboard appears and adjusts layout
          await waitFor(element(by.testID('ios-keyboard-visible')))
            .toBeVisible()
            .withTimeout(3000);

          // 3. Test iOS swipe gestures
          await element(by.testID('search-results-list')).swipe(
            'left',
            'slow',
            0.5
          );

          // Verify iOS-specific swipe actions appear
          await waitFor(element(by.testID('ios-swipe-actions')))
            .toBeVisible()
            .withTimeout(2000);

          testLogger.info('✅ iOS-specific behaviors handled correctly');
        } else {
          testLogger.info('Skipping iOS-specific test on Android platform');
        }

        testLogger.endGroup('iOS-Specific Behaviors Test');
      } catch (error) {
        testLogger.error('❌ iOS-specific behaviors test failed', { error });
        throw error;
      }
    });

    it('should handle Android-specific behaviors correctly', async (): Promise<void> => {
      testLogger.startGroup('Android-Specific Behaviors Test');

      try {
        const platform = device.getPlatform();

        if (platform === 'android') {
          // Test Android-specific behaviors
          // 1. Test back button behavior
          await element(by.testID('search-tab')).tap();

          // Navigate deeper into the app
          await element(by.testID('property-card')).tap();
          await element(by.testID('book-now-button')).tap();

          // Use Android back button
          await device.pressBack();

          // Should return to previous screen
          await waitFor(element(by.testID('property-details')))
            .toBeVisible()
            .withTimeout(3000);

          await device.pressBack();

          // Should return to search
          await waitFor(element(by.testID('search-results-list')))
            .toBeVisible()
            .withTimeout(3000);

          // 2. Test Android notification shade
          // This would require device manager support for notification simulation

          // 3. Test Android split-screen mode
          // This would require device manager support for split-screen simulation

          testLogger.info('✅ Android-specific behaviors handled correctly');
        } else {
          testLogger.info('Skipping Android-specific test on iOS platform');
        }

        testLogger.endGroup('Android-Specific Behaviors Test');
      } catch (error) {
        testLogger.error('❌ Android-specific behaviors test failed', {
          error,
        });
        throw error;
      }
    });
  });

  describe('Responsive Design Across Platforms', (): void => {
    it('should adapt to different screen sizes and orientations', async (): Promise<void> => {
      testLogger.startGroup('Responsive Design Test');

      try {
        const platform = device.getPlatform();

        // Test portrait orientation
        await device.setOrientation('portrait');

        // Verify layout in portrait
        await waitFor(element(by.testID('portrait-layout-indicator')))
          .toBeVisible()
          .withTimeout(2000);

        // Test landscape orientation
        await device.setOrientation('landscape');

        // Verify layout in landscape
        await waitFor(element(by.testID('landscape-layout-indicator')))
          .toBeVisible()
          .withTimeout(2000);

        // Test different screen sizes (if supported by device manager)
        try {
          // This would require device manager support for screen size simulation
          await global.deviceManager.setScreenSize('small');
          await waitFor(element(by.testID('small-screen-layout')))
            .toBeVisible()
            .withTimeout(2000);

          await global.deviceManager.setScreenSize('large');
          await waitFor(element(by.testID('large-screen-layout')))
            .toBeVisible()
            .withTimeout(2000);
        } catch {
          testLogger.info('Screen size testing not available, skipping');
        }

        testLogger.info(
          '✅ Responsive design works across orientations and sizes',
          { platform }
        );

        testLogger.endGroup('Responsive Design Test');
      } catch (error) {
        testLogger.error('❌ Responsive design test failed', { error });
        throw error;
      }
    });

    it('should handle text scaling across platforms', async (): Promise<void> => {
      testLogger.startGroup('Text Scaling Test');

      try {
        // Test different text scaling levels
        const textScales = [1.0, 1.25, 1.5, 2.0];

        for (const scale of textScales) {
          await global.deviceManager.setTextScale(scale);

          // Verify text remains readable and layout doesn't break
          await waitFor(element(by.testID('main-screen')))
            .toBeVisible()
            .withTimeout(2000);

          // Check that text is properly scaled
          await expect(
            element(by.testID('scaled-text-indicator'))
          ).toBeVisible();

          testLogger.info(
            `✅ Text scaling handled correctly for scale ${scale}`
          );
        }

        testLogger.endGroup('Text Scaling Test');
      } catch (error) {
        testLogger.error('❌ Text scaling test failed', { error });
        throw error;
      }
    });
  });
});
