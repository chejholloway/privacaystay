import { device, element, by, waitFor, expect } from 'detox';
import { createTestLogger, measureExecutionTime } from '../utils/logger';

const testLogger = createTestLogger('Authentication E2E');

describe('🔐 Authentication Flow E2E Tests', () => {
  beforeAll(async (): Promise<void> => {
    testLogger.info('Starting Authentication E2E test suite');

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
    await global.testDataManager.cleanupTestData('auth_test');
  });

  afterEach(async (): Promise<void> => {
    // Take screenshot for debugging if test failed
    const testState = expect.getState();
    if (testState.numPassingAsserts === 0) {
      await global.deviceManager.takeScreenshot('auth_test_failed', true);
    }
  });

  describe('Login Flow Tests', (): void => {
    it('should successfully login with valid credentials', async (): Promise<void> => {
      testLogger.startGroup('Valid Login Test');

      try {
        // Get test user credentials
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        const loginTime = await measureExecutionTime(
          'Complete Login Flow',
          async () => {
            // Navigate to login screen
            await waitFor(element(by.testID('login-button')))
              .toBeVisible()
              .withTimeout(10000);

            await element(by.testID('login-button')).tap();

            // Wait for login form
            await waitFor(element(by.testID('login-form')))
              .toBeVisible()
              .withTimeout(5000);

            // Enter credentials
            await element(by.testID('email-input')).typeText(testUser.email);
            await element(by.testID('password-input')).typeText(
              testUser.password
            );

            // Submit login
            await element(by.testID('login-submit-button')).tap();

            // Wait for successful login
            await waitFor(element(by.testID('main-screen')))
              .toBeVisible()
              .withTimeout(10000);

            // Verify user is logged in
            await expect(
              element(by.testID('user-profile-button'))
            ).toBeVisible();

            testLogger.info('✅ Login successful', {
              email: testUser.email,
              userType: testUser.profile.is_host ? 'host' : 'guest',
            });
          }
        );

        // Performance assertion
        if (loginTime > 5000) {
          testLogger.warn('Login took longer than expected', { loginTime });
        }

        testLogger.endGroup('Valid Login Test');
      } catch (error) {
        testLogger.error('❌ Login test failed', { error });
        throw error;
      }
    });

    it('should show error for invalid credentials', async (): Promise<void> => {
      testLogger.startGroup('Invalid Credentials Test');

      try {
        // Navigate to login screen
        await element(by.testID('login-button')).tap();

        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);

        // Enter invalid credentials
        await element(by.testID('email-input')).typeText('invalid@example.com');
        await element(by.testID('password-input')).typeText('wrongpassword');

        // Submit login
        await element(by.testID('login-submit-button')).tap();

        // Wait for error message
        await waitFor(element(by.testID('login-error-message')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify error message content
        await expect(element(by.text('Invalid credentials'))).toBeVisible();

        // Verify still on login screen
        await expect(element(by.testID('login-form'))).toBeVisible();

        testLogger.info('✅ Invalid credentials handled correctly');
        testLogger.endGroup('Invalid Credentials Test');
      } catch (error) {
        testLogger.error('❌ Invalid credentials test failed', { error });
        throw error;
      }
    });

    it('should validate required fields', async (): Promise<void> => {
      testLogger.startGroup('Field Validation Test');

      try {
        await element(by.testID('login-button')).tap();

        await waitFor(element(by.testID('login-form')))
          .toBeVisible()
          .withTimeout(5000);

        // Try to submit without credentials
        await element(by.testID('login-submit-button')).tap();

        // Check email validation
        await expect(element(by.testID('email-error'))).toBeVisible();

        // Enter invalid email format
        await element(by.testID('email-input')).typeText('invalid-email');
        await element(by.testID('login-submit-button')).tap();

        // Check email format validation
        await expect(
          element(by.text('Please enter a valid email'))
        ).toBeVisible();

        // Enter valid email but no password
        await element(by.testID('email-input')).clearText();
        await element(by.testID('email-input')).typeText('test@example.com');
        await element(by.testID('login-submit-button')).tap();

        // Check password validation
        await expect(element(by.testID('password-error'))).toBeVisible();

        testLogger.info('✅ Field validation working correctly');
        testLogger.endGroup('Field Validation Test');
      } catch (error) {
        testLogger.error('❌ Field validation test failed', { error });
        throw error;
      }
    });
  });

  describe('Biometric Authentication Tests', (): void => {
    beforeEach(async (): Promise<void> => {
      // Login first to enable biometric setup
      const testUser = await global.testDataManager.getTestUser(
        'guest@privatestays.com'
      );
      if (!testUser) {
        throw new Error('Test user not found');
      }

      await performLogin(testUser);
    });

    it('should enable biometric authentication', async (): Promise<void> => {
      testLogger.startGroup('Enable Biometric Auth');

      try {
        // Navigate to security settings
        await element(by.testID('user-profile-button')).tap();

        await waitFor(element(by.testID('security-settings-button')))
          .toBeVisible()
          .withTimeout(5000);

        await element(by.testID('security-settings-button')).tap();

        // Enable biometric authentication
        await waitFor(element(by.testID('biometric-toggle')))
          .toBeVisible()
          .withTimeout(5000);

        await element(by.testID('biometric-toggle')).tap();

        // Handle biometric setup dialog
        await global.deviceManager.simulateBiometricAuth(true);

        // Verify biometric is enabled
        await expect(
          element(by.testID('biometric-enabled-indicator'))
        ).toBeVisible();

        testLogger.info('✅ Biometric authentication enabled successfully');
        testLogger.endGroup('Enable Biometric Auth');
      } catch (error) {
        testLogger.error('❌ Biometric enable test failed', { error });
        throw error;
      }
    });

    it('should login with successful biometric authentication', async (): Promise<void> => {
      testLogger.startGroup('Biometric Login Success');

      try {
        // Enable biometric first
        await enableBiometricAuth();

        // Logout to test biometric login
        await performLogout();

        // Navigate to login
        await element(by.testID('login-button')).tap();

        // Look for biometric login option
        await waitFor(element(by.testID('biometric-login-button')))
          .toBeVisible()
          .withTimeout(5000);

        // Attempt biometric login
        await element(by.testID('biometric-login-button')).tap();

        // Simulate successful biometric authentication
        await global.deviceManager.simulateBiometricAuth(true);

        // Wait for successful login
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(8000);

        await expect(element(by.testID('user-profile-button'))).toBeVisible();

        testLogger.info('✅ Biometric login successful');
        testLogger.endGroup('Biometric Login Success');
      } catch (error) {
        testLogger.error('❌ Biometric login success test failed', { error });
        throw error;
      }
    });

    it('should handle failed biometric authentication', async (): Promise<void> => {
      testLogger.startGroup('Biometric Login Failure');

      try {
        await enableBiometricAuth();
        await performLogout();

        // Navigate to login and try biometric
        await element(by.testID('login-button')).tap();
        await element(by.testID('biometric-login-button')).tap();

        // Simulate failed biometric authentication
        await global.deviceManager.simulateBiometricAuth(false);

        // Should show fallback to password login
        await waitFor(element(by.testID('fallback-to-password')))
          .toBeVisible()
          .withTimeout(5000);

        // Verify still on login screen
        await expect(element(by.testID('login-form'))).toBeVisible();

        testLogger.info('✅ Biometric failure handled correctly');
        testLogger.endGroup('Biometric Login Failure');
      } catch (error) {
        testLogger.error('❌ Biometric failure test failed', { error });
        throw error;
      }
    });
  });

  describe('Logout Flow Tests', (): void => {
    beforeEach(async (): Promise<void> => {
      // Ensure user is logged in
      const testUser = await global.testDataManager.getTestUser(
        'guest@privatestays.com'
      );
      if (!testUser) {
        throw new Error('Test user not found');
      }

      await performLogin(testUser);
    });

    it('should successfully logout user', async (): Promise<void> => {
      testLogger.startGroup('Logout Test');

      try {
        const logoutTime = await measureExecutionTime(
          'Complete Logout Flow',
          async () => {
            // Access user menu
            await element(by.testID('user-profile-button')).tap();

            await waitFor(element(by.testID('logout-button')))
              .toBeVisible()
              .withTimeout(5000);

            // Logout
            await element(by.testID('logout-button')).tap();

            // Confirm logout if confirmation dialog appears
            try {
              await waitFor(element(by.testID('confirm-logout-button')))
                .toBeVisible()
                .withTimeout(2000);

              await element(by.testID('confirm-logout-button')).tap();
            } catch {
              // No confirmation dialog, continue
            }

            // Wait for login screen
            await waitFor(element(by.testID('login-button')))
              .toBeVisible()
              .withTimeout(8000);

            // Verify user is logged out
            await expect(
              element(by.testID('user-profile-button'))
            ).not.toBeVisible();
          }
        );

        testLogger.info('✅ Logout successful', { logoutTime });
        testLogger.endGroup('Logout Test');
      } catch (error) {
        testLogger.error('❌ Logout test failed', { error });
        throw error;
      }
    });

    it('should clear user data on logout', async (): Promise<void> => {
      testLogger.startGroup('Clear Data on Logout');

      try {
        // Navigate to a screen with user data
        await element(by.testID('bookings-tab')).tap();

        // Verify user has bookings visible
        await waitFor(element(by.testID('user-bookings-list')))
          .toBeVisible()
          .withTimeout(5000);

        // Logout
        await performLogout();

        // Login again
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await performLogin(testUser);

        // Check if data was properly cleared and reloaded
        await element(by.testID('bookings-tab')).tap();

        // Should show loading state initially
        await waitFor(element(by.testID('loading-indicator')))
          .toBeVisible()
          .withTimeout(3000);

        testLogger.info('✅ User data cleared on logout');
        testLogger.endGroup('Clear Data on Logout');
      } catch (error) {
        testLogger.error('❌ Clear data test failed', { error });
        throw error;
      }
    });
  });

  describe('Session Management Tests', (): void => {
    it('should handle expired session gracefully', async (): Promise<void> => {
      testLogger.startGroup('Expired Session Handling');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await performLogin(testUser);

        // Simulate session expiry by clearing auth tokens
        // This would typically be done through device manager or test utilities
        await global.deviceManager.resetAppState();

        // Relaunch app to simulate returning after session expiry
        await device.launchApp({ newInstance: false });

        // Should redirect to login screen
        await waitFor(element(by.testID('login-button')))
          .toBeVisible()
          .withTimeout(10000);

        // Verify session expired message
        await expect(
          element(by.text('Session expired. Please login again.'))
        ).toBeVisible();

        testLogger.info('✅ Expired session handled correctly');
        testLogger.endGroup('Expired Session Handling');
      } catch (error) {
        testLogger.error('❌ Session expiry test failed', { error });
        throw error;
      }
    });

    it('should maintain session through app backgrounding', async (): Promise<void> => {
      testLogger.startGroup('Session Persistence');

      try {
        // Login first
        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await performLogin(testUser);

        // Verify logged in state
        await expect(element(by.testID('main-screen'))).toBeVisible();

        // Background app for 5 seconds
        await global.deviceManager.simulateAppBackgrounding(5000);

        // Verify still logged in
        await expect(element(by.testID('main-screen'))).toBeVisible();

        await expect(element(by.testID('user-profile-button'))).toBeVisible();

        testLogger.info('✅ Session maintained through backgrounding');
        testLogger.endGroup('Session Persistence');
      } catch (error) {
        testLogger.error('❌ Session persistence test failed', { error });
        throw error;
      }
    });
  });

  describe('Error Handling Tests', (): void => {
    it('should handle network errors during login', async (): Promise<void> => {
      testLogger.startGroup('Network Error Handling');

      try {
        // Set offline network condition
        await global.deviceManager.setNetworkConditions('offline');

        // Attempt login
        await element(by.testID('login-button')).tap();

        const testUser = await global.testDataManager.getTestUser(
          'guest@privatestays.com'
        );
        if (!testUser) {
          throw new Error('Test user not found');
        }

        await element(by.testID('email-input')).typeText(testUser.email);
        await element(by.testID('password-input')).typeText(testUser.password);
        await element(by.testID('login-submit-button')).tap();

        // Should show network error
        await waitFor(element(by.testID('network-error-message')))
          .toBeVisible()
          .withTimeout(8000);

        // Restore network
        await global.deviceManager.setNetworkConditions('wifi');

        // Retry should work
        await element(by.testID('retry-login-button')).tap();

        // Should eventually succeed
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(15000);

        testLogger.info('✅ Network error handled correctly');
        testLogger.endGroup('Network Error Handling');
      } catch (error) {
        testLogger.error('❌ Network error test failed', { error });
        throw error;
      }
    });
  });
});

/**
 * Helper function to enable biometric authentication
 */
async function enableBiometricAuth(): Promise<void> {
  try {
    await element(by.testID('user-profile-button')).tap();
    await waitFor(element(by.testID('security-settings-button')))
      .toBeVisible()
      .withTimeout(5000);
    await waitFor(element(by.testID('biometric-toggle')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.testID('biometric-toggle')).tap();
    await global.deviceManager.simulateBiometricAuth(true);

    await waitFor(element(by.testID('biometric-enabled-indicator')))
      .toBeVisible()
      .withTimeout(5000);
  } catch (error) {
    testLogger.error('Failed to enable biometric auth', { error });
    throw error;
  }
}
