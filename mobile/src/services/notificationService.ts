import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { log } from "../utils/logger";

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface NotificationPreferences {
  bookingUpdates: boolean;
  messages: boolean;
  paymentConfirmations: boolean;
  marketingUpdates: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface PushToken {
  token: string;
  type: "expo" | "fcm" | "apns";
  deviceId: string;
  platform: "ios" | "android";
}

class NotificationService {
  private static instance: NotificationService;
  private pushToken: string | null = null;
  private preferences: NotificationPreferences = {
    bookingUpdates: true,
    messages: true,
    paymentConfirmations: true,
    marketingUpdates: false,
    soundEnabled: true,
    vibrationEnabled: true,
  };

  private constructor() {}

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Initialize notification service and request permissions
   */
  async initialize(): Promise<boolean> {
    try {
      // Load saved preferences
      await this.loadPreferences();

      // Request permissions
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        log.warn("Notification permissions not granted");
        return false;
      }

      // Register for push notifications
      const token = await this.registerForPushNotifications();
      if (token) {
        this.pushToken = token;
        await this.savePushToken(token);
        return true;
      }

      return false;
    } catch (error) {
      log.error("Failed to initialize notification service:", error);
      return false;
    }
  }

  /**
   * Request notification permissions from the user
   */
  async requestPermissions(): Promise<boolean> {
    try {
      if (!Device.isDevice) {
        log.warn("Push notifications only work on physical devices");
        return false;
      }

      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        log.warn("Notification permission denied");
        return false;
      }

      return true;
    } catch (error) {
      log.error("Error requesting notification permissions:", error);
      return false;
    }
  }

  /**
   * Register device for push notifications and get token
   */
  async registerForPushNotifications(): Promise<string | null> {
    try {
      if (!Device.isDevice) {
        log.warn("Push notifications only work on physical devices");
        return null;
      }

      // Get the push token
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      });

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF231F7C",
        });
      }

      return tokenData.data;
    } catch (error) {
      log.error("Error registering for push notifications:", error);
      return null;
    }
  }

  /**
   * Get current push token
   */
  getPushToken(): string | null {
    return this.pushToken;
  }

  /**
   * Get push token with device information
   */
  async getPushTokenWithDeviceInfo(): Promise<PushToken | null> {
    if (!this.pushToken) {
      return null;
    }

    return {
      token: this.pushToken,
      type: "expo",
      deviceId: Constants.deviceId || "unknown",
      platform: Platform.OS as "ios" | "android",
    };
  }

  /**
   * Save push token to local storage
   */
  private async savePushToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem("pushToken", token);
    } catch (error) {
      log.error("Error saving push token:", error);
    }
  }

  /**
   * Load push token from local storage
   */
  async loadPushToken(): Promise<string | null> {
    try {
      const token = await AsyncStorage.getItem("pushToken");
      if (token) {
        this.pushToken = token;
      }
      return token;
    } catch (error) {
      log.error("Error loading push token:", error);
      return null;
    }
  }

  /**
   * Update notification preferences
   */
  async updatePreferences(
    newPreferences: Partial<NotificationPreferences>
  ): Promise<void> {
    try {
      this.preferences = { ...this.preferences, ...newPreferences };
      await AsyncStorage.setItem(
        "notificationPreferences",
        JSON.stringify(this.preferences)
      );
    } catch (error) {
      log.error("Error updating notification preferences:", error);
    }
  }

  /**
   * Get current notification preferences
   */
  getPreferences(): NotificationPreferences {
    return { ...this.preferences };
  }

  /**
   * Load notification preferences from storage
   */
  private async loadPreferences(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem("notificationPreferences");
      if (stored) {
        this.preferences = { ...this.preferences, ...JSON.parse(stored) };
      }
    } catch (error) {
      log.error("Error loading notification preferences:", error);
    }
  }

  /**
   * Check if notifications are enabled for a specific type
   */
  isNotificationEnabled(type: keyof NotificationPreferences): boolean {
    return this.preferences[type] as boolean;
  }

  /**
   * Clear all notification data (for logout)
   */
  async clearNotificationData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(["pushToken", "notificationPreferences"]);
      this.pushToken = null;
      this.preferences = {
        bookingUpdates: true,
        messages: true,
        paymentConfirmations: true,
        marketingUpdates: false,
        soundEnabled: true,
        vibrationEnabled: true,
      };
    } catch (error) {
      log.error("Error clearing notification data:", error);
    }
  }

  /**
   * Schedule a local notification
   */
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: any,
    trigger?: Notifications.NotificationTriggerInput
  ): Promise<string> {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: this.preferences.soundEnabled ? "default" : undefined,
      },
      trigger: trigger || null,
    });
  }

  /**
   * Cancel a scheduled notification
   */
  async cancelNotification(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }

  /**
   * Cancel all scheduled notifications
   */
  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  /**
   * Get notification permission status
   */
  async getPermissionStatus(): Promise<Notifications.PermissionStatus> {
    const { status } = await Notifications.getPermissionsAsync();
    return status;
  }

  /**
   * Open device notification settings
   */
  async openNotificationSettings(): Promise<void> {
    if (Platform.OS === "ios") {
      // Use Linking to open iOS settings since openSettingsAsync may not be available
      const { Linking } = require("react-native");
      await Linking.openURL("app-settings:");
    } else {
      // For Android, we would need to use a different approach
      log.info("Opening notification settings not supported on Android");
    }
  }
}

export default NotificationService.getInstance();
