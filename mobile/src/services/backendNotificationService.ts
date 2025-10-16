import { NotificationApi } from "@vacation-rental/api-client";
import {
  PushToken,
  NotificationSubscription,
  NotificationPreferences,
  NotificationHistory,
  NotificationSettings,
} from "@vacation-rental/shared-types";
import notificationService from "./notificationService";
import AsyncStorage from "@react-native-async-storage/async-storage";

class BackendNotificationService {
  private static instance: BackendNotificationService;
  private notificationApi: NotificationApi;
  private currentSubscription: NotificationSubscription | null = null;

  private constructor() {
    this.notificationApi = new NotificationApi();
  }

  static getInstance(): BackendNotificationService {
    if (!BackendNotificationService.instance) {
      BackendNotificationService.instance = new BackendNotificationService();
    }
    return BackendNotificationService.instance;
  }

  /**
   * Initialize backend integration
   */
  async initialize(): Promise<boolean> {
    try {
      // Load existing subscription from storage
      await this.loadSubscription();

      // Get current push token
      const pushTokenData =
        await notificationService.getPushTokenWithDeviceInfo();
      if (!pushTokenData) {
        console.warn("No push token available for backend registration");
        return false;
      }

      // Register or update subscription with backend
      if (this.currentSubscription) {
        await this.updateSubscription(pushTokenData);
      } else {
        await this.registerWithBackend(pushTokenData);
      }

      return true;
    } catch (error) {
      console.error(
        "Failed to initialize backend notification service:",
        error
      );
      return false;
    }
  }

  /**
   * Register device with backend notification service
   */
  async registerWithBackend(
    pushTokenData: PushToken
  ): Promise<NotificationSubscription | null> {
    try {
      const subscription =
        await this.notificationApi.registerDevice(pushTokenData);
      this.currentSubscription = subscription;
      await this.saveSubscription(subscription);

      console.log(
        "Successfully registered device with backend:",
        subscription.id
      );
      return subscription;
    } catch (error) {
      console.error("Failed to register device with backend:", error);
      return null;
    }
  }

  /**
   * Update existing subscription with new push token
   */
  async updateSubscription(
    pushTokenData: PushToken
  ): Promise<NotificationSubscription | null> {
    if (!this.currentSubscription) {
      return this.registerWithBackend(pushTokenData);
    }

    try {
      const updatedSubscription = await this.notificationApi.updatePushToken(
        this.currentSubscription.id,
        pushTokenData.token
      );

      this.currentSubscription = updatedSubscription;
      await this.saveSubscription(updatedSubscription);

      console.log("Successfully updated push token with backend");
      return updatedSubscription;
    } catch (error) {
      console.error("Failed to update push token with backend:", error);
      // If update fails, try to register as new device
      return this.registerWithBackend(pushTokenData);
    }
  }

  /**
   * Sync notification preferences with backend
   */
  async syncPreferences(
    preferences: Partial<NotificationPreferences>
  ): Promise<boolean> {
    if (!this.currentSubscription) {
      console.warn("No subscription available to sync preferences");
      return false;
    }

    try {
      const updatedSubscription = await this.notificationApi.updatePreferences(
        this.currentSubscription.id,
        preferences
      );

      this.currentSubscription = updatedSubscription;
      await this.saveSubscription(updatedSubscription);

      console.log("Successfully synced preferences with backend");
      return true;
    } catch (error) {
      console.error("Failed to sync preferences with backend:", error);
      return false;
    }
  }

  /**
   * Get notification history from backend
   */
  async getNotificationHistory(
    page: number = 1,
    limit: number = 50
  ): Promise<NotificationHistory | null> {
    try {
      return await this.notificationApi.getNotificationHistory(page, limit);
    } catch (error) {
      console.error("Failed to get notification history from backend:", error);
      return null;
    }
  }

  /**
   * Mark notification as read on backend
   */
  async markAsReadOnBackend(notificationId: string): Promise<boolean> {
    try {
      await this.notificationApi.markAsRead(notificationId);
      return true;
    } catch (error) {
      console.error("Failed to mark notification as read on backend:", error);
      return false;
    }
  }

  /**
   * Mark multiple notifications as read on backend
   */
  async markMultipleAsReadOnBackend(
    notificationIds: string[]
  ): Promise<boolean> {
    try {
      await this.notificationApi.markMultipleAsRead(notificationIds);
      return true;
    } catch (error) {
      console.error(
        "Failed to mark multiple notifications as read on backend:",
        error
      );
      return false;
    }
  }

  /**
   * Get notification settings from backend
   */
  async getNotificationSettings(): Promise<NotificationSettings | null> {
    try {
      return await this.notificationApi.getNotificationSettings();
    } catch (error) {
      console.error("Failed to get notification settings from backend:", error);
      return null;
    }
  }

  /**
   * Update notification settings on backend
   */
  async updateNotificationSettings(
    preferences: Partial<NotificationPreferences>
  ): Promise<NotificationSettings | null> {
    try {
      const settings =
        await this.notificationApi.updateNotificationSettings(preferences);

      // Also sync with local notification service
      await notificationService.updatePreferences(preferences);

      return settings;
    } catch (error) {
      console.error(
        "Failed to update notification settings on backend:",
        error
      );
      return null;
    }
  }

  /**
   * Send test notification through backend
   */
  async sendTestNotification(): Promise<boolean> {
    try {
      const result = await this.notificationApi.sendTestNotification(
        "Test Notification",
        "This is a test notification sent from the mobile app"
      );

      console.log("Test notification sent:", result.notificationId);
      return true;
    } catch (error) {
      console.error("Failed to send test notification:", error);
      return false;
    }
  }

  /**
   * Subscribe to specific notification type
   */
  async subscribeToNotificationType(
    type: "booking" | "message" | "payment" | "marketing",
    enabled: boolean
  ): Promise<boolean> {
    try {
      await this.notificationApi.subscribeToNotificationType(type, enabled);

      // Update local preferences
      const preferences = {
        [`${type}Updates`]: enabled,
      } as Partial<NotificationPreferences>;
      await notificationService.updatePreferences(preferences);

      return true;
    } catch (error) {
      console.error(
        `Failed to ${enabled ? "subscribe to" : "unsubscribe from"} ${type} notifications:`,
        error
      );
      return false;
    }
  }

  /**
   * Get current subscription
   */
  getCurrentSubscription(): NotificationSubscription | null {
    return this.currentSubscription;
  }

  /**
   * Deactivate current subscription
   */
  async deactivateSubscription(): Promise<boolean> {
    if (!this.currentSubscription) {
      return true;
    }

    try {
      await this.notificationApi.deactivateSubscription(
        this.currentSubscription.id
      );
      this.currentSubscription = null;
      await this.clearSubscription();

      console.log("Successfully deactivated subscription");
      return true;
    } catch (error) {
      console.error("Failed to deactivate subscription:", error);
      return false;
    }
  }

  /**
   * Handle user logout - deactivate subscription
   */
  async handleLogout(): Promise<void> {
    await this.deactivateSubscription();
    await notificationService.clearNotificationData();
  }

  /**
   * Save subscription to local storage
   */
  private async saveSubscription(
    subscription: NotificationSubscription
  ): Promise<void> {
    try {
      await AsyncStorage.setItem(
        "notificationSubscription",
        JSON.stringify(subscription)
      );
    } catch (error) {
      console.error("Error saving notification subscription:", error);
    }
  }

  /**
   * Load subscription from local storage
   */
  private async loadSubscription(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem("notificationSubscription");
      if (stored) {
        this.currentSubscription = JSON.parse(stored);
      }
    } catch (error) {
      console.error("Error loading notification subscription:", error);
    }
  }

  /**
   * Clear subscription from local storage
   */
  private async clearSubscription(): Promise<void> {
    try {
      await AsyncStorage.removeItem("notificationSubscription");
    } catch (error) {
      console.error("Error clearing notification subscription:", error);
    }
  }

  /**
   * Sync notification read status with backend (batch operation)
   */
  async syncReadStatus(
    readNotifications: Array<{ id: string; readAt: number }>
  ): Promise<void> {
    if (readNotifications.length === 0) return;

    try {
      const notificationIds = readNotifications.map((n) => n.id);
      await this.markMultipleAsReadOnBackend(notificationIds);

      console.log(
        `Synced read status for ${notificationIds.length} notifications`
      );
    } catch (error) {
      console.error("Failed to sync read status with backend:", error);
    }
  }

  /**
   * Get notification delivery analytics
   */
  async getNotificationAnalytics(notificationId: string) {
    try {
      return await this.notificationApi.getNotificationAnalytics(
        notificationId
      );
    } catch (error) {
      console.error("Failed to get notification analytics:", error);
      return null;
    }
  }

  /**
   * Check notification delivery status
   */
  async checkDeliveryStatus(notificationId: string) {
    try {
      return await this.notificationApi.getDeliveryStatus(notificationId);
    } catch (error) {
      console.error("Failed to check delivery status:", error);
      return null;
    }
  }
}

export default BackendNotificationService.getInstance();
