// Smart Notifications & Alerts Service

import { supabase } from "@/lib/supabase";
import { format, isAfter, isBefore, addDays, subDays } from "date-fns";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  priority: "low" | "medium" | "high" | "urgent";
  category: NotificationCategory;
  isRead: boolean;
  isArchived: boolean;
  actionUrl?: string;
  actionLabel?: string;
  createdAt: string;
  expiresAt?: string;
}

export type NotificationType =
  | "booking_received"
  | "booking_confirmed"
  | "booking_cancelled"
  | "booking_modified"
  | "check_in_reminder"
  | "check_out_reminder"
  | "review_received"
  | "price_optimization"
  | "calendar_gap"
  | "maintenance_reminder"
  | "revenue_milestone"
  | "market_trend"
  | "payment_received"
  | "guest_message"
  | "property_performance"
  | "seasonal_pricing"
  | "competitor_alert";

export type NotificationCategory =
  | "bookings"
  | "revenue"
  | "maintenance"
  | "marketing"
  | "guest_communication"
  | "system";

export interface NotificationPreferences {
  userId: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  smsNotifications: boolean;
  categories: {
    bookings: boolean;
    revenue: boolean;
    maintenance: boolean;
    marketing: boolean;
    guest_communication: boolean;
    system: boolean;
  };
  quietHours: {
    enabled: boolean;
    startTime: string; // HH:mm format
    endTime: string; // HH:mm format
  };
  frequency: "immediate" | "hourly" | "daily" | "weekly";
}

export interface NotificationTemplate {
  type: NotificationType;
  title: string;
  message: string;
  priority: "low" | "medium" | "high" | "urgent";
  category: NotificationCategory;
  actionLabel?: string;
  variables: string[]; // Template variables like {propertyName}, {guestName}
}

// Notification templates
export const NOTIFICATION_TEMPLATES: Record<
  NotificationType,
  NotificationTemplate
> = {
  booking_received: {
    type: "booking_received",
    title: "New Booking Request",
    message:
      "You have a new booking request for {propertyName} from {guestName} for {checkInDate} - {checkOutDate}",
    priority: "high",
    category: "bookings",
    actionLabel: "Review Booking",
    variables: ["propertyName", "guestName", "checkInDate", "checkOutDate"],
  },
  booking_confirmed: {
    type: "booking_confirmed",
    title: "Booking Confirmed",
    message:
      "Booking for {propertyName} has been confirmed. Guest {guestName} will check in on {checkInDate}",
    priority: "medium",
    category: "bookings",
    actionLabel: "View Details",
    variables: ["propertyName", "guestName", "checkInDate"],
  },
  booking_cancelled: {
    type: "booking_cancelled",
    title: "Booking Cancelled",
    message:
      "Booking for {propertyName} from {guestName} has been cancelled. Dates {checkInDate} - {checkOutDate} are now available",
    priority: "medium",
    category: "bookings",
    actionLabel: "Update Calendar",
    variables: ["propertyName", "guestName", "checkInDate", "checkOutDate"],
  },
  booking_modified: {
    type: "booking_modified",
    title: "Booking Modified",
    message:
      "Booking for {propertyName} has been modified by {guestName}. New dates: {checkInDate} - {checkOutDate}",
    priority: "medium",
    category: "bookings",
    actionLabel: "Review Changes",
    variables: ["propertyName", "guestName", "checkInDate", "checkOutDate"],
  },
  check_in_reminder: {
    type: "check_in_reminder",
    title: "Guest Check-in Tomorrow",
    message:
      "{guestName} is checking into {propertyName} tomorrow. Make sure everything is ready!",
    priority: "high",
    category: "bookings",
    actionLabel: "View Checklist",
    variables: ["guestName", "propertyName"],
  },
  check_out_reminder: {
    type: "check_out_reminder",
    title: "Guest Check-out Today",
    message:
      "{guestName} is checking out of {propertyName} today. Schedule cleaning and inspection.",
    priority: "medium",
    category: "bookings",
    actionLabel: "Schedule Tasks",
    variables: ["guestName", "propertyName"],
  },
  review_received: {
    type: "review_received",
    title: "New Review Received",
    message: "{guestName} left a {rating}-star review for {propertyName}",
    priority: "medium",
    category: "guest_communication",
    actionLabel: "View Review",
    variables: ["guestName", "rating", "propertyName"],
  },
  price_optimization: {
    type: "price_optimization",
    title: "Price Optimization Alert",
    message: "Consider adjusting prices for {propertyName}. {recommendation}",
    priority: "medium",
    category: "revenue",
    actionLabel: "Update Pricing",
    variables: ["propertyName", "recommendation"],
  },
  calendar_gap: {
    type: "calendar_gap",
    title: "Calendar Gap Detected",
    message:
      "{propertyName} has a {gapDays}-day gap between bookings starting {startDate}. Consider adjusting pricing.",
    priority: "low",
    category: "revenue",
    actionLabel: "View Calendar",
    variables: ["propertyName", "gapDays", "startDate"],
  },
  maintenance_reminder: {
    type: "maintenance_reminder",
    title: "Maintenance Due",
    message: "{maintenanceTask} is due for {propertyName} on {dueDate}",
    priority: "medium",
    category: "maintenance",
    actionLabel: "Schedule Task",
    variables: ["maintenanceTask", "propertyName", "dueDate"],
  },
  revenue_milestone: {
    type: "revenue_milestone",
    title: "Revenue Milestone Reached!",
    message:
      "Congratulations! You've reached ${milestone} in total revenue this {period}",
    priority: "low",
    category: "revenue",
    actionLabel: "View Analytics",
    variables: ["milestone", "period"],
  },
  market_trend: {
    type: "market_trend",
    title: "Market Trend Alert",
    message:
      "Market rates in {location} have {trend} by {percentage}%. Consider adjusting your pricing.",
    priority: "low",
    category: "marketing",
    actionLabel: "View Market Data",
    variables: ["location", "trend", "percentage"],
  },
  payment_received: {
    type: "payment_received",
    title: "Payment Received",
    message:
      "Payment of ${amount} received for {propertyName} booking from {guestName}",
    priority: "low",
    category: "revenue",
    actionLabel: "View Transaction",
    variables: ["amount", "propertyName", "guestName"],
  },
  guest_message: {
    type: "guest_message",
    title: "New Message from Guest",
    message: "{guestName} sent you a message about {propertyName}",
    priority: "high",
    category: "guest_communication",
    actionLabel: "Reply",
    variables: ["guestName", "propertyName"],
  },
  property_performance: {
    type: "property_performance",
    title: "Property Performance Update",
    message: "{propertyName} has {metric} compared to last month. {insight}",
    priority: "low",
    category: "marketing",
    actionLabel: "View Analytics",
    variables: ["propertyName", "metric", "insight"],
  },
  seasonal_pricing: {
    type: "seasonal_pricing",
    title: "Seasonal Pricing Reminder",
    message:
      "{season} season is approaching. Consider updating prices for {propertyName}",
    priority: "low",
    category: "revenue",
    actionLabel: "Update Pricing",
    variables: ["season", "propertyName"],
  },
  competitor_alert: {
    type: "competitor_alert",
    title: "Competitor Price Alert",
    message:
      "Similar properties in {location} are priced {comparison} than {propertyName}",
    priority: "low",
    category: "marketing",
    actionLabel: "View Comparison",
    variables: ["location", "comparison", "propertyName"],
  },
};

export class NotificationService {
  /**
   * Create a new notification
   */
  static async createNotification(
    userId: string,
    type: NotificationType,
    data: Record<string, any> = {},
    customMessage?: string
  ): Promise<Notification> {
    try {
      const template = NOTIFICATION_TEMPLATES[type];
      const message =
        customMessage || this.interpolateTemplate(template.message, data);
      const title = this.interpolateTemplate(template.title, data);

      const notification: Omit<Notification, "id" | "createdAt"> = {
        userId,
        type,
        title,
        message,
        data,
        priority: template.priority,
        category: template.category,
        isRead: false,
        isArchived: false,
        actionUrl: this.generateActionUrl(type, data),
        actionLabel: template.actionLabel,
      };

      const { data: created, error } = await supabase
        .from("notifications")
        .insert([notification])
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Send real-time notification if user is online
      await this.sendRealTimeNotification(userId, created);

      return created;
    } catch (error) {
      console.error("Error creating notification:", error);
      throw error;
    }
  }

  /**
   * Get notifications for a user
   */
  static async getNotifications(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      category?: NotificationCategory;
      unreadOnly?: boolean;
      includeArchived?: boolean;
    } = {}
  ): Promise<{ notifications: Notification[]; total: number }> {
    try {
      let query = supabase
        .from("notifications")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (options.category) {
        query = query.eq("category", options.category);
      }

      if (options.unreadOnly) {
        query = query.eq("is_read", false);
      }

      if (!options.includeArchived) {
        query = query.eq("is_archived", false);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.range(
          options.offset,
          options.offset + (options.limit || 10) - 1
        );
      }

      const { data: notifications, error, count } = await query;

      if (error) {
        throw error;
      }

      return {
        notifications: notifications || [],
        total: count || 0,
      };
    } catch (error) {
      console.error("Error getting notifications:", error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  static async markAllAsRead(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  }

  /**
   * Archive notification
   */
  static async archiveNotification(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_archived: true })
        .eq("id", notificationId);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error("Error archiving notification:", error);
      throw error;
    }
  }

  /**
   * Get notification preferences for a user
   */
  static async getPreferences(
    userId: string
  ): Promise<NotificationPreferences> {
    try {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      // Return default preferences if none exist
      if (!data) {
        return this.getDefaultPreferences(userId);
      }

      return data;
    } catch (error) {
      console.error("Error getting notification preferences:", error);
      return this.getDefaultPreferences(userId);
    }
  }

  /**
   * Update notification preferences
   */
  static async updatePreferences(
    userId: string,
    preferences: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    try {
      const { data, error } = await supabase
        .from("notification_preferences")
        .upsert([{ user_id: userId, ...preferences }])
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error updating notification preferences:", error);
      throw error;
    }
  }

  /**
   * Generate smart notifications based on user activity and data
   */
  static async generateSmartNotifications(userId: string): Promise<void> {
    try {
      // Get user's properties
      const { data: properties } = await supabase
        .from("properties")
        .select("*")
        .eq("host_id", userId)
        .eq("is_active", true);

      if (!properties || properties.length === 0) {
        return;
      }

      // Check for upcoming check-ins (tomorrow)
      await this.checkUpcomingCheckIns(userId, properties);

      // Check for calendar gaps
      await this.checkCalendarGaps(userId, properties);

      // Check for price optimization opportunities
      await this.checkPriceOptimization(userId, properties);

      // Check for maintenance reminders
      await this.checkMaintenanceReminders(userId, properties);

      // Check for revenue milestones
      await this.checkRevenueMilestones(userId);
    } catch (error) {
      console.error("Error generating smart notifications:", error);
    }
  }

  /**
   * Private helper methods
   */
  private static interpolateTemplate(
    template: string,
    data: Record<string, any>
  ): string {
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return data[key] || match;
    });
  }

  private static generateActionUrl(
    type: NotificationType,
    data: Record<string, any>
  ): string {
    switch (type) {
      case "booking_received":
      case "booking_confirmed":
      case "booking_cancelled":
      case "booking_modified":
        return `/host/bookings/${data.bookingId}`;
      case "check_in_reminder":
      case "check_out_reminder":
        return `/host/calendar`;
      case "review_received":
        return `/host/reviews`;
      case "price_optimization":
      case "calendar_gap":
      case "seasonal_pricing":
        return `/host/calendar`;
      case "maintenance_reminder":
        return `/host/properties/${data.propertyId}`;
      case "revenue_milestone":
      case "property_performance":
        return `/host/earnings`;
      case "market_trend":
      case "competitor_alert":
        return `/host/market-insights`;
      case "guest_message":
        return `/host/messages/${data.conversationId}`;
      case "payment_received":
        return `/host/payments`;
      default:
        return "/host/dashboard";
    }
  }

  private static async sendRealTimeNotification(
    userId: string,
    notification: Notification
  ): Promise<void> {
    // In a real implementation, this would send via WebSocket or Server-Sent Events
    // For now, we'll use Supabase real-time subscriptions
    try {
      await supabase.channel(`notifications:${userId}`).send({
        type: "broadcast",
        event: "new_notification",
        payload: notification,
      });
    } catch (error) {
      console.error("Error sending real-time notification:", error);
    }
  }

  private static getDefaultPreferences(
    userId: string
  ): NotificationPreferences {
    return {
      userId,
      emailNotifications: true,
      pushNotifications: true,
      smsNotifications: false,
      categories: {
        bookings: true,
        revenue: true,
        maintenance: true,
        marketing: false,
        guest_communication: true,
        system: true,
      },
      quietHours: {
        enabled: true,
        startTime: "22:00",
        endTime: "08:00",
      },
      frequency: "immediate",
    };
  }

  private static async checkUpcomingCheckIns(
    userId: string,
    properties: any[]
  ): Promise<void> {
    const tomorrow = addDays(new Date(), 1);
    const tomorrowStr = format(tomorrow, "yyyy-MM-dd");

    for (const property of properties) {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*, guest:profiles!bookings_guest_id_fkey(full_name)")
        .eq("property_id", property.id)
        .eq("check_in", tomorrowStr)
        .eq("status", "confirmed");

      for (const booking of bookings || []) {
        await this.createNotification(userId, "check_in_reminder", {
          propertyName: property.title,
          guestName: booking.guest?.full_name || "Guest",
          bookingId: booking.id,
        });
      }
    }
  }

  private static async checkCalendarGaps(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // Implementation for detecting calendar gaps
    // This would analyze booking patterns and identify gaps that could be filled
  }

  private static async checkPriceOptimization(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // Implementation for price optimization alerts
    // This would analyze market data and suggest price adjustments
  }

  private static async checkMaintenanceReminders(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // Implementation for maintenance reminders
    // This would check maintenance schedules and send reminders
  }

  private static async checkRevenueMilestones(userId: string): Promise<void> {
    // Implementation for revenue milestone notifications
    // This would track revenue goals and celebrate achievements
  }
}

// Mock notification service for development
export class MockNotificationService {
  static getMockNotifications(userId: string): Notification[] {
    const now = new Date();
    return [
      {
        id: "1",
        userId,
        type: "booking_received",
        title: "New Booking Request",
        message:
          "You have a new booking request for Luxury Beach House from John Smith for Dec 15 - Dec 18",
        priority: "high",
        category: "bookings",
        isRead: false,
        isArchived: false,
        actionUrl: "/host/bookings/1",
        actionLabel: "Review Booking",
        createdAt: format(subDays(now, 0), "yyyy-MM-dd HH:mm:ss"),
        data: { propertyName: "Luxury Beach House", guestName: "John Smith" },
      },
      {
        id: "2",
        userId,
        type: "price_optimization",
        title: "Price Optimization Alert",
        message:
          "Consider increasing prices for Mountain Cabin by 15% for the holiday season",
        priority: "medium",
        category: "revenue",
        isRead: false,
        isArchived: false,
        actionUrl: "/host/calendar",
        actionLabel: "Update Pricing",
        createdAt: format(subDays(now, 1), "yyyy-MM-dd HH:mm:ss"),
        data: {
          propertyName: "Mountain Cabin",
          recommendation: "increase by 15%",
        },
      },
      {
        id: "3",
        userId,
        type: "check_in_reminder",
        title: "Guest Check-in Tomorrow",
        message:
          "Sarah Johnson is checking into Downtown Penthouse tomorrow. Make sure everything is ready!",
        priority: "high",
        category: "bookings",
        isRead: true,
        isArchived: false,
        actionUrl: "/host/calendar",
        actionLabel: "View Checklist",
        createdAt: format(subDays(now, 1), "yyyy-MM-dd HH:mm:ss"),
        data: {
          propertyName: "Downtown Penthouse",
          guestName: "Sarah Johnson",
        },
      },
      {
        id: "4",
        userId,
        type: "revenue_milestone",
        title: "Revenue Milestone Reached!",
        message:
          "Congratulations! You've reached $10,000 in total revenue this month",
        priority: "low",
        category: "revenue",
        isRead: true,
        isArchived: false,
        actionUrl: "/host/earnings",
        actionLabel: "View Analytics",
        createdAt: format(subDays(now, 2), "yyyy-MM-dd HH:mm:ss"),
        data: { milestone: "10000", period: "month" },
      },
      {
        id: "5",
        userId,
        type: "review_received",
        title: "New Review Received",
        message: "Mike Davis left a 5-star review for Luxury Beach House",
        priority: "medium",
        category: "guest_communication",
        isRead: true,
        isArchived: false,
        actionUrl: "/host/reviews",
        actionLabel: "View Review",
        createdAt: format(subDays(now, 3), "yyyy-MM-dd HH:mm:ss"),
        data: {
          propertyName: "Luxury Beach House",
          guestName: "Mike Davis",
          rating: "5",
        },
      },
    ];
  }

  static getMockPreferences(userId: string): NotificationPreferences {
    return {
      userId,
      emailNotifications: true,
      pushNotifications: true,
      smsNotifications: false,
      categories: {
        bookings: true,
        revenue: true,
        maintenance: true,
        marketing: false,
        guest_communication: true,
        system: true,
      },
      quietHours: {
        enabled: true,
        startTime: "22:00",
        endTime: "08:00",
      },
      frequency: "immediate",
    };
  }
}
