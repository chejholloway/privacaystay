import * as Notifications from "expo-notifications";
import { Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { log } from "../utils/logger";

export interface NotificationData {
  type: "booking" | "message" | "payment" | "general";
  id: string;
  title: string;
  body: string;
  data?: any;
  timestamp: number;
  read: boolean;
  deepLink?: string;
}

export interface DeepLinkData {
  screen: string;
  params?: Record<string, any>;
}

class NotificationHandler {
  private static instance: NotificationHandler;
  private notificationHistory: NotificationData[] = [];
  private listeners: {
    received: ((notification: NotificationData) => void)[];
    tapped: ((notification: NotificationData) => void)[];
    historyUpdated: (() => void)[];
  } = {
    received: [],
    tapped: [],
    historyUpdated: [],
  };

  private constructor() {
    this.setupNotificationListeners();
    this.loadNotificationHistory();
  }

  static getInstance(): NotificationHandler {
    if (!NotificationHandler.instance) {
      NotificationHandler.instance = new NotificationHandler();
    }
    return NotificationHandler.instance;
  }

  /**
   * Set up notification event listeners
   */
  private setupNotificationListeners() {
    // Handle notifications received while app is in foreground
    Notifications.addNotificationReceivedListener((notification) => {
      const notificationData = this.parseNotification(notification);
      this.addToHistory(notificationData);
      this.notifyListeners("received", notificationData);
    });

    // Handle notification taps
    Notifications.addNotificationResponseReceivedListener((response) => {
      const notificationData = this.parseNotification(response.notification);
      this.markAsRead(notificationData.id);
      this.notifyListeners("tapped", notificationData);
      this.handleDeepLink(notificationData);
    });
  }

  /**
   * Parse Expo notification into our format
   */
  private parseNotification(
    notification: Notifications.Notification
  ): NotificationData {
    const { request } = notification;
    const { content } = request;

    return {
      type: (content.data?.type as NotificationData["type"]) || "general",
      id: request.identifier,
      title: content.title || "Notification",
      body: content.body || "",
      data: content.data,
      timestamp: notification.date,
      read: false,
      deepLink: content.data?.deepLink as string | undefined,
    };
  }

  /**
   * Add notification to history and persist
   */
  private async addToHistory(notification: NotificationData) {
    this.notificationHistory.unshift(notification);

    // Keep only last 100 notifications
    if (this.notificationHistory.length > 100) {
      this.notificationHistory = this.notificationHistory.slice(0, 100);
    }

    await this.saveNotificationHistory();
    this.notifyListeners("historyUpdated");
  }

  /**
   * Handle deep linking from notification tap
   */
  private handleDeepLink(notification: NotificationData) {
    if (notification.deepLink) {
      try {
        // Parse deep link and navigate
        const deepLinkData = this.parseDeepLink(notification.deepLink);
        this.navigateToScreen(deepLinkData);
      } catch (error) {
        log.error("Error handling deep link:", error);
      }
    }
  }

  /**
   * Parse deep link URL into navigation data
   */
  private parseDeepLink(deepLink: string): DeepLinkData {
    // Handle different deep link formats
    // Example: vacationrental://booking/123 or vacationrental://messages/456
    const url = new URL(deepLink);
    const pathParts = url.pathname.split("/").filter(Boolean);

    if (pathParts.length === 0) {
      return { screen: "Home" };
    }

    const screen = pathParts[0];
    const id = pathParts[1];

    switch (screen) {
      case "booking":
        return {
          screen: "BookingDetails",
          params: { bookingId: id },
        };
      case "messages":
        return {
          screen: "Messages",
          params: { conversationId: id },
        };
      case "property":
        return {
          screen: "PropertyDetails",
          params: { propertyId: id },
        };
      default:
        return { screen: "Home" };
    }
  }

  /**
   * Navigate to screen (this would be implemented with navigation service)
   */
  private navigateToScreen(deepLinkData: DeepLinkData) {
    // This would typically use a navigation service
    // For now, we'll just log the navigation intent
    log.debug("Navigate to:", deepLinkData);

    // In a real implementation, you would use something like:
    // NavigationService.navigate(deepLinkData.screen, deepLinkData.params);
  }

  /**
   * Get notification history
   */
  getNotificationHistory(): NotificationData[] {
    return [...this.notificationHistory];
  }

  /**
   * Get unread notification count
   */
  getUnreadCount(): number {
    return this.notificationHistory.filter((n) => !n.read).length;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string) {
    const notification = this.notificationHistory.find(
      (n) => n.id === notificationId
    );
    if (notification && !notification.read) {
      notification.read = true;
      await this.saveNotificationHistory();
      this.notifyListeners("historyUpdated");

      // Update app badge
      await this.updateAppBadge();
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead() {
    let hasChanges = false;
    this.notificationHistory.forEach((notification) => {
      if (!notification.read) {
        notification.read = true;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      await this.saveNotificationHistory();
      this.notifyListeners("historyUpdated");
      await this.updateAppBadge();
    }
  }

  /**
   * Delete notification from history
   */
  async deleteNotification(notificationId: string) {
    const index = this.notificationHistory.findIndex(
      (n) => n.id === notificationId
    );
    if (index !== -1) {
      this.notificationHistory.splice(index, 1);
      await this.saveNotificationHistory();
      this.notifyListeners("historyUpdated");
      await this.updateAppBadge();
    }
  }

  /**
   * Clear all notification history
   */
  async clearHistory() {
    this.notificationHistory = [];
    await this.saveNotificationHistory();
    this.notifyListeners("historyUpdated");
    await this.updateAppBadge();
  }

  /**
   * Update app badge count
   */
  private async updateAppBadge() {
    const unreadCount = this.getUnreadCount();
    await Notifications.setBadgeCountAsync(unreadCount);
  }

  /**
   * Save notification history to storage
   */
  private async saveNotificationHistory() {
    try {
      await AsyncStorage.setItem(
        "notificationHistory",
        JSON.stringify(this.notificationHistory)
      );
    } catch (error) {
      log.error("Error saving notification history:", error);
    }
  }

  /**
   * Load notification history from storage
   */
  private async loadNotificationHistory() {
    try {
      const stored = await AsyncStorage.getItem("notificationHistory");
      if (stored) {
        this.notificationHistory = JSON.parse(stored);
        await this.updateAppBadge();
      }
    } catch (error) {
      log.error("Error loading notification history:", error);
    }
  }

  /**
   * Add event listener
   */
  addEventListener<T extends keyof typeof this.listeners>(
    event: T,
    listener: (typeof this.listeners)[T][0]
  ) {
    this.listeners[event].push(listener as any);

    // Return unsubscribe function
    return () => {
      const index = this.listeners[event].indexOf(listener as any);
      if (index !== -1) {
        this.listeners[event].splice(index, 1);
      }
    };
  }

  /**
   * Notify event listeners
   */
  private notifyListeners<T extends keyof typeof this.listeners>(
    event: T,
    ...args: any[]
  ) {
    this.listeners[event].forEach((listener) => {
      try {
        (listener as any)(...args);
      } catch (error) {
        log.error(`Error in ${event} listener:`, error);
      }
    });
  }

  /**
   * Handle notification when app is launched from notification
   */
  async handleAppLaunchFromNotification() {
    try {
      const response = await Notifications.getLastNotificationResponseAsync();
      if (response) {
        const notificationData = this.parseNotification(response.notification);
        this.markAsRead(notificationData.id);
        this.handleDeepLink(notificationData);
      }
    } catch (error) {
      log.error("Error handling app launch from notification:", error);
    }
  }

  /**
   * Create a local notification for testing
   */
  async createTestNotification() {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Test Notification",
        body: "This is a test notification from the app",
        data: {
          type: "general",
          deepLink: "vacationrental://home",
        },
      },
      trigger: null, // Show immediately
    });
  }
}

export default NotificationHandler.getInstance();
