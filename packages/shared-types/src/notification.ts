export interface PushToken {
  token: string;
  type: "expo" | "fcm" | "apns";
  deviceId: string;
  platform: "ios" | "android";
}

export interface NotificationPreferences {
  bookingUpdates: boolean;
  messages: boolean;
  paymentConfirmations: boolean;
  marketingUpdates: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface NotificationData {
  id: string;
  type: "booking" | "message" | "payment" | "general";
  title: string;
  body: string;
  data?: Record<string, any>;
  timestamp: number;
  read: boolean;
  deepLink?: string;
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
  scheduledFor?: string;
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

export interface NotificationHistory {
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
}

export interface NotificationSettings {
  preferences: NotificationPreferences;
  subscriptions: NotificationSubscription[];
}

export interface NotificationDeliveryStatus {
  notificationId: string;
  status: "pending" | "sent" | "delivered" | "failed";
  sentAt?: string;
  deliveredAt?: string;
  failureReason?: string;
}
