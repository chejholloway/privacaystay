import { BaseApiClient } from "./base-api-client";
import { PushToken } from "../../shared-types/src/notification";

export interface NotificationPreferences {
  bookingUpdates: boolean;
  messages: boolean;
  paymentConfirmations: boolean;
  marketingUpdates: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface NotificationSubscription {
  id: string;
  userId: string;
  pushToken: string;
  platform: "ios" | "android";
  deviceId: string;
  preferences: NotificationPreferences;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SendNotificationRequest {
  userId?: string;
  userIds?: string[];
  title: string;
  body: string;
  data?: Record<string, any>;
  type: "booking" | "message" | "payment" | "general";
  deepLink?: string;
  scheduledFor?: string; // ISO date string
}

export interface NotificationAnalytics {
  notificationId: string;
  sent: number;
  delivered: number;
  opened: number;
  failed: number;
  deliveryRate: number;
  openRate: number;
}

export class NotificationApi extends BaseApiClient {
  /**
   * Register device for push notifications
   */
  async registerDevice(
    pushTokenData: PushToken
  ): Promise<NotificationSubscription> {
    return this.post("/api/notifications/register", pushTokenData);
  }

  /**
   * Update push token for existing device
   */
  async updatePushToken(
    subscriptionId: string,
    pushToken: string
  ): Promise<NotificationSubscription> {
    return this.put(
      `/api/notifications/subscriptions/${subscriptionId}/token`,
      {
        pushToken,
      }
    );
  }

  /**
   * Update notification preferences
   */
  async updatePreferences(
    subscriptionId: string,
    preferences: Partial<NotificationPreferences>
  ): Promise<NotificationSubscription> {
    return this.put(
      `/api/notifications/subscriptions/${subscriptionId}/preferences`,
      {
        preferences,
      }
    );
  }

  /**
   * Get user's notification subscriptions
   */
  async getSubscriptions(): Promise<NotificationSubscription[]> {
    return this.get("/api/notifications/subscriptions");
  }

  /**
   * Get specific subscription by ID
   */
  async getSubscription(
    subscriptionId: string
  ): Promise<NotificationSubscription> {
    return this.get(`/api/notifications/subscriptions/${subscriptionId}`);
  }

  /**
   * Deactivate a notification subscription
   */
  async deactivateSubscription(subscriptionId: string): Promise<void> {
    return this.delete(`/api/notifications/subscriptions/${subscriptionId}`);
  }

  /**
   * Send a notification (admin/system use)
   */
  async sendNotification(
    request: SendNotificationRequest
  ): Promise<{ notificationId: string }> {
    return this.post("/api/notifications/send", request);
  }

  /**
   * Get notification history for current user
   */
  async getNotificationHistory(
    page: number = 1,
    limit: number = 50
  ): Promise<{
    notifications: Array<{
      id: string;
      title: string;
      body: string;
      type: string;
      data?: Record<string, any>;
      sentAt: string;
      readAt?: string;
      deepLink?: string;
    }>;
    total: number;
    page: number;
    totalPages: number;
  }> {
    return this.get("/api/notifications/history", {
      params: { page, limit },
    });
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    return this.post(`/api/notifications/${notificationId}/read`);
  }

  /**
   * Mark multiple notifications as read
   */
  async markMultipleAsRead(notificationIds: string[]): Promise<void> {
    return this.post("/api/notifications/read-multiple", {
      notificationIds,
    });
  }

  /**
   * Get notification analytics (admin use)
   */
  async getNotificationAnalytics(
    notificationId: string
  ): Promise<NotificationAnalytics> {
    return this.get(`/api/notifications/${notificationId}/analytics`);
  }

  /**
   * Test notification endpoint (development use)
   */
  async sendTestNotification(
    title: string = "Test Notification",
    body: string = "This is a test notification"
  ): Promise<{ notificationId: string }> {
    return this.post("/api/notifications/test", {
      title,
      body,
      type: "general",
    });
  }

  /**
   * Get notification settings/preferences for current user
   */
  async getNotificationSettings(): Promise<{
    preferences: NotificationPreferences;
    subscriptions: NotificationSubscription[];
  }> {
    return this.get("/api/notifications/settings");
  }

  /**
   * Update global notification settings
   */
  async updateNotificationSettings(
    preferences: Partial<NotificationPreferences>
  ): Promise<{
    preferences: NotificationPreferences;
    subscriptions: NotificationSubscription[];
  }> {
    return this.put("/api/notifications/settings", {
      preferences,
    });
  }

  /**
   * Subscribe to specific notification types
   */
  async subscribeToNotificationType(
    type: "booking" | "message" | "payment" | "marketing",
    enabled: boolean
  ): Promise<void> {
    return this.post("/api/notifications/subscribe", {
      type,
      enabled,
    });
  }

  /**
   * Get notification delivery status
   */
  async getDeliveryStatus(notificationId: string): Promise<{
    notificationId: string;
    status: "pending" | "sent" | "delivered" | "failed";
    sentAt?: string;
    deliveredAt?: string;
    failureReason?: string;
  }> {
    return this.get(`/api/notifications/${notificationId}/status`);
  }
}
