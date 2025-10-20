import { device, element, by, waitFor } from 'detox';
import { Platform } from 'react-native';
import { logger } from './logger';
import fs from 'fs/promises';
import path from 'path';

/**
 * Screenshot metadata
 */
interface ScreenshotMetadata {
  testName: string;
  timestamp: string;
  platform: string;
  device: string;
  screenSize: { width: number; height: number };
  failure?: boolean;
}

/**
 * Device manager for E2E tests
 * Handles device setup, cleanup, screenshots, and cross-platform compatibility
 */
export class DeviceManager {
  private screenshotsDir: string;
  private isDeviceReady: boolean = false;

  constructor() {
    this.screenshotsDir = path.join(__dirname, '../../e2e/screenshots');
  }

  /**
   * Setup device for testing
   */
  async setupDevice(): Promise<void> {
    try {
      logger.info('📱 Setting up device for E2E tests');

      // Ensure screenshots directory exists
      await fs.mkdir(this.screenshotsDir, { recursive: true });

      // Configure device permissions and settings
      await this.configureDevicePermissions();

      // Set device orientation
      await this.setDeviceOrientation('portrait');

      // Clear app data and restart
      await this.resetAppState();

      this.isDeviceReady = true;
      logger.info('✅ Device setup completed successfully');
    } catch (error) {
      logger.error('❌ Failed to setup device', { error });
      throw error;
    }
  }

  /**
   * Configure device permissions for testing
   */
  private async configureDevicePermissions(): Promise<void> {
    try {
      const permissions: Record<string, string> = {
        notifications: 'YES',
        location: 'inuse',
        camera: 'YES',
        photos: 'YES',
        contacts: 'YES',
        microphone: 'YES',
      };

      logger.debug('🔐 Configuring device permissions', { permissions });

      // Launch app with permissions
      await device.launchApp({
        permissions,
        newInstance: true,
      });

      // Handle platform-specific permission dialogs
      if (Platform.OS === 'ios') {
        await this.handleIosPermissions();
      } else {
        await this.handleAndroidPermissions();
      }
    } catch (error) {
      logger.error('Failed to configure device permissions', { error });
      throw error;
    }
  }

  /**
   * Handle iOS-specific permission dialogs
   */
  private async handleIosPermissions(): Promise<void> {
    try {
      // Location permission dialog
      try {
        await waitFor(
          element(by.text('Allow "Vacation Rental" to access your location?'))
        )
          .toBeVisible()
          .withTimeout(3000);

        await element(by.text('Allow While Using App')).tap();
        logger.debug('✅ Location permission granted (iOS)');
      } catch {
        // Permission dialog didn't appear, continue
      }

      // Notification permission dialog
      try {
        await waitFor(
          element(
            by.text('"Vacation Rental" Would Like to Send You Notifications')
          )
        )
          .toBeVisible()
          .withTimeout(3000);

        await element(by.text('Allow')).tap();
        logger.debug('✅ Notification permission granted (iOS)');
      } catch {
        // Permission dialog didn't appear, continue
      }

      // Biometric permission dialog
      try {
        await waitFor(element(by.text('Touch ID & Passcode')))
          .toBeVisible()
          .withTimeout(2000);

        await element(by.text('Use Touch ID')).tap();
        logger.debug('✅ Biometric permission configured (iOS)');
      } catch {
        // Biometric setup not required, continue
      }
    } catch (error) {
      logger.warn('Some iOS permissions could not be configured', { error });
    }
  }

  /**
   * Handle Android-specific permission dialogs
   */
  private async handleAndroidPermissions(): Promise<void> {
    try {
      // Location permission
      try {
        await waitFor(
          element(
            by.text("Allow Vacation Rental to access this device's location?")
          )
        )
          .toBeVisible()
          .withTimeout(3000);

        await element(by.text('ALLOW')).tap();
        logger.debug('✅ Location permission granted (Android)');
      } catch {
        // Permission dialog didn't appear, continue
      }

      // Notification permission (Android 13+)
      try {
        await waitFor(
          element(by.text('Allow Vacation Rental to send you notifications?'))
        )
          .toBeVisible()
          .withTimeout(3000);

        await element(by.text('ALLOW')).tap();
        logger.debug('✅ Notification permission granted (Android)');
      } catch {
        // Permission dialog didn't appear or not required
      }

      // Camera permission
      try {
        await waitFor(
          element(
            by.text('Allow Vacation Rental to take pictures and record video?')
          )
        )
          .toBeVisible()
          .withTimeout(2000);

        await element(by.text('ALLOW')).tap();
        logger.debug('✅ Camera permission granted (Android)');
      } catch {
        // Permission dialog didn't appear, continue
      }
    } catch (error) {
      logger.warn('Some Android permissions could not be configured', {
        error,
      });
    }
  }

  /**
   * Reset app state to clean condition
   */
  async resetAppState(): Promise<void> {
    try {
      logger.debug('🔄 Resetting app state');

      // Terminate app
      await device.terminateApp();

      // Clear app data
      await device.clearKeychain();

      // Launch app fresh
      await device.launchApp({
        newInstance: true,
        permissions: {
          notifications: 'YES',
          location: 'inuse',
          camera: 'YES',
          photos: 'YES',
        },
      });

      // Wait for app to be ready
      await this.waitForAppReady();

      logger.debug('✅ App state reset successfully');
    } catch (error) {
      logger.error('Failed to reset app state', { error });
      throw error;
    }
  }

  /**
   * Wait for app to be in ready state
   */
  async waitForAppReady(timeout: number = 10000): Promise<void> {
    try {
      // Wait for splash screen to disappear and main content to load
      await waitFor(element(by.testID('app-ready-indicator')))
        .toBeVisible()
        .withTimeout(timeout);

      logger.debug('✅ App is ready for testing');
    } catch {
      // Fallback: wait for any main screen element
      try {
        await waitFor(element(by.testID('main-screen')))
          .toBeVisible()
          .withTimeout(timeout);

        logger.debug('✅ App main screen loaded');
      } catch (fallbackError) {
        logger.warn('App ready state uncertain, continuing with tests', {
          error: fallbackError,
        });
      }
    }
  }

  /**
   * Set device orientation
   */
  async setDeviceOrientation(
    orientation: 'portrait' | 'landscape'
  ): Promise<void> {
    try {
      await device.setOrientation(orientation);

      // Wait for orientation change to complete
      await new Promise(resolve => setTimeout(resolve, 1000));

      logger.debug(`📱 Device orientation set to: ${orientation}`);
    } catch (error) {
      logger.error(`Failed to set device orientation to ${orientation}`, {
        error,
      });
    }
  }

  /**
   * Take screenshot with metadata
   */
  async takeScreenshot(
    testName: string,
    failure: boolean = false
  ): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const sanitizedTestName = testName.replace(/[^a-zA-Z0-9-_]/g, '_');
      const prefix = failure ? 'FAILED' : 'SUCCESS';

      const filename = `${prefix}_${sanitizedTestName}_${timestamp}.png`;
      const screenshotPath = path.join(this.screenshotsDir, filename);

      // Take screenshot
      await device.takeScreenshot(filename);

      // Create metadata file
      const metadata: ScreenshotMetadata = {
        testName,
        timestamp: new Date().toISOString(),
        platform: Platform.OS,
        device: device.getPlatform(),
        screenSize: await this.getScreenSize(),
        failure,
      };

      const metadataPath = path.join(
        this.screenshotsDir,
        `${filename.replace('.png', '.json')}`
      );

      await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));

      logger.info(`📸 Screenshot captured: ${filename}`, {
        testName,
        failure,
        path: screenshotPath,
      });

      return screenshotPath;
    } catch (error) {
      logger.error(`Failed to take screenshot for test: ${testName}`, {
        error,
      });
      return '';
    }
  }

  /**
   * Get screen size
   */
  private async getScreenSize(): Promise<{ width: number; height: number }> {
    try {
      // This would typically use device-specific APIs
      // For now, return common sizes based on platform
      if (Platform.OS === 'ios') {
        return { width: 375, height: 812 }; // iPhone 12/13/14 size
      } else {
        return { width: 393, height: 851 }; // Pixel 5 size
      }
    } catch (error) {
      logger.warn('Could not determine screen size', { error });
      return { width: 375, height: 667 }; // Default fallback
    }
  }

  /**
   * Simulate network conditions
   */
  async setNetworkConditions(
    condition: 'wifi' | '4g' | '3g' | 'offline'
  ): Promise<void> {
    try {
      logger.info(`🌐 Setting network condition: ${condition}`);

      switch (condition) {
        case 'offline':
          await device.setNetworkConnection({
            airplane: true,
            wifi: false,
            data: false,
          });
          break;
        case 'wifi':
          await device.setNetworkConnection({
            airplane: false,
            wifi: true,
            data: false,
          });
          break;
        case '4g':
        case '3g':
          await device.setNetworkConnection({
            airplane: false,
            wifi: false,
            data: true,
          });
          break;
      }

      // Wait for network state to stabilize
      await new Promise(resolve => setTimeout(resolve, 2000));

      logger.debug(`✅ Network condition set to: ${condition}`);
    } catch (error) {
      logger.error(`Failed to set network condition to ${condition}`, {
        error,
      });
    }
  }

  /**
   * Simulate biometric authentication
   */
  async simulateBiometricAuth(success: boolean = true): Promise<void> {
    try {
      logger.debug(
        `🔐 Simulating biometric authentication: ${success ? 'success' : 'failure'}`
      );

      if (Platform.OS === 'ios') {
        if (success) {
          await device.matchFace();
        } else {
          await device.unmatchFace();
        }
      } else {
        if (success) {
          await device.matchFingerprint();
        } else {
          await device.unmatchFingerprint();
        }
      }

      logger.debug(
        `✅ Biometric authentication simulated: ${success ? 'success' : 'failure'}`
      );
    } catch (error) {
      logger.error('Failed to simulate biometric authentication', { error });
    }
  }

  /**
   * Simulate device shake
   */
  async shakeDevice(): Promise<void> {
    try {
      await device.shake();
      logger.debug('📱 Device shake simulated');
    } catch (error) {
      logger.error('Failed to simulate device shake', { error });
    }
  }

  /**
   * Put app in background and bring back to foreground
   */
  async simulateAppBackgrounding(duration: number = 3000): Promise<void> {
    try {
      logger.debug(`📱 Simulating app backgrounding for ${duration}ms`);

      // Send app to background
      await device.sendToHome();

      // Wait for specified duration
      await new Promise(resolve => setTimeout(resolve, duration));

      // Bring app back to foreground
      await device.launchApp({ newInstance: false });

      // Wait for app to resume
      await this.waitForAppReady();

      logger.debug('✅ App backgrounding simulation completed');
    } catch (error) {
      logger.error('Failed to simulate app backgrounding', { error });
    }
  }

  /**
   * Reset device to clean state
   */
  async resetDevice(): Promise<void> {
    try {
      logger.info('🧹 Resetting device to clean state');

      // Terminate app
      await device.terminateApp();

      // Reset network conditions
      await this.setNetworkConditions('wifi');

      // Reset orientation
      await this.setDeviceOrientation('portrait');

      // Clear keychain
      await device.clearKeychain();

      this.isDeviceReady = false;

      logger.info('✅ Device reset completed');
    } catch (error) {
      logger.error('Failed to reset device', { error });
    }
  }

  /**
   * Check if device is ready for testing
   */
  isReady(): boolean {
    return this.isDeviceReady;
  }

  /**
   * Get device information
   */
  async getDeviceInfo(): Promise<{
    platform: string;
    device: string;
    orientation: string;
    networkType: string;
  }> {
    try {
      return {
        platform: Platform.OS,
        device: device.getPlatform(),
        orientation: 'portrait', // Would be dynamically determined
        networkType: 'wifi', // Would be dynamically determined
      };
    } catch (error) {
      logger.error('Failed to get device info', { error });
      return {
        platform: 'unknown',
        device: 'unknown',
        orientation: 'portrait',
        networkType: 'unknown',
      };
    }
  }

  /**
   * Create device state snapshot for debugging
   */
  async createDeviceSnapshot(testName: string): Promise<void> {
    try {
      const deviceInfo = await this.getDeviceInfo();
      const screenshot = await this.takeScreenshot(
        `${testName}_device_snapshot`
      );

      const snapshot = {
        testName,
        timestamp: new Date().toISOString(),
        deviceInfo,
        screenshot,
        isReady: this.isDeviceReady,
      };

      const snapshotPath = path.join(
        this.screenshotsDir,
        `device_snapshot_${testName}_${Date.now()}.json`
      );

      await fs.writeFile(snapshotPath, JSON.stringify(snapshot, null, 2));

      logger.debug('📸 Device snapshot created', { testName, snapshotPath });
    } catch (error) {
      logger.error('Failed to create device snapshot', { error, testName });
    }
  }
}
