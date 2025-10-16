// React hook for notifications management

import { useState, useEffect, useCallback } from "react";
import {
  NotificationService,
  MockNotificationService,
  Notification,
  NotificationPreferences,
  NotificationCategory,
  NotificationType,
} from "@/lib/notification-service";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

interface UseNotificationsOptions {
  userId: string;
  autoLoad?: boolean;
  useMockData?: boolean;
  realTimeUpdates?: boolean;
}

interface UseNotificationsReturn {
  // Data
  notifications: Notification[];
  unreadCount: number;
  preferences: NotificationPreferences | null;

  // State
  loading: boolean;
  error: string | null;

  // Actions
  loadNotifications: (options?: {
    category?: NotificationCategory;
    unreadOnly?: boolean;
  }) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  archiveNotification: (notificationId: string) => Promise<void>;
  updatePreferences: (
    preferences: Partial<NotificationPreferences>
  ) => Promise<void>;
  createNotification: (
    type: NotificationType,
    data?: Record<string, unknown>
  ) => Promise<void>;
  refresh: () => Promise<void>;
}

// Check if we should use mock data
function shouldUseMockData(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("localhost")
  );
}

export function useNotifications({
  userId,
  autoLoad = true,
  useMockData = shouldUseMockData(),
  realTimeUpdates = true,
}: UseNotificationsOptions): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] =
    useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { toast } = useToast();

  const loadNotifications = useCallback(
    async (
      options: {
        category?: NotificationCategory;
        unreadOnly?: boolean;
      } = {}
    ) => {
      if (!userId) return;

      setLoading(true);
      setError(null);

      try {
        if (useMockData) {
          // Use mock data for development
          await new Promise((resolve) => setTimeout(resolve, 500));
          const mockNotifications =
            MockNotificationService.getMockNotifications(userId);

          let filtered = mockNotifications;
          if (options.category) {
            filtered = filtered.filter((n) => n.category === options.category);
          }
          if (options.unreadOnly) {
            filtered = filtered.filter((n) => !n.isRead);
          }

          setNotifications(filtered);
        } else {
          // Use real data
          const { notifications: data } =
            await NotificationService.getNotifications(userId, {
              limit: 50,
              category: options.category,
              unreadOnly: options.unreadOnly,
              includeArchived: false,
            });

          setNotifications(data);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load notifications";
        setError(errorMessage);
        console.error("Error loading notifications:", err);
      } finally {
        setLoading(false);
      }
    },
    [userId, useMockData]
  );

  const loadPreferences = useCallback(async () => {
    if (!userId) return;

    try {
      if (useMockData) {
        const mockPreferences =
          MockNotificationService.getMockPreferences(userId);
        setPreferences(mockPreferences);
      } else {
        const prefs = await NotificationService.getPreferences(userId);
        setPreferences(prefs);
      }
    } catch (err) {
      console.error("Error loading preferences:", err);
    }
  }, [userId, useMockData]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      try {
        if (!useMockData) {
          await NotificationService.markAsRead(notificationId);
        }

        // Update local state
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notificationId ? { ...n, isRead: true } : n
          )
        );

        toast({
          title: "Notification marked as read",
          duration: 2000,
        });
      } catch (err) {
        console.error("Error marking notification as read:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to mark notification as read",
        });
      }
    },
    [useMockData, toast]
  );

  const markAllAsRead = useCallback(async () => {
    try {
      if (!useMockData) {
        await NotificationService.markAllAsRead(userId);
      }

      // Update local state
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

      toast({
        title: "All notifications marked as read",
        duration: 2000,
      });
    } catch (err) {
      console.error("Error marking all notifications as read:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to mark all notifications as read",
      });
    }
  }, [userId, useMockData, toast]);

  const archiveNotification = useCallback(
    async (notificationId: string) => {
      try {
        if (!useMockData) {
          await NotificationService.archiveNotification(notificationId);
        }

        // Remove from local state
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));

        toast({
          title: "Notification archived",
          duration: 2000,
        });
      } catch (err) {
        console.error("Error archiving notification:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to archive notification",
        });
      }
    },
    [useMockData, toast]
  );

  const updatePreferences = useCallback(
    async (newPreferences: Partial<NotificationPreferences>) => {
      try {
        if (!useMockData) {
          const updated = await NotificationService.updatePreferences(
            userId,
            newPreferences
          );
          setPreferences(updated);
        } else {
          // Update mock preferences
          setPreferences((prev) =>
            prev ? { ...prev, ...newPreferences } : null
          );
        }

        toast({
          title: "Notification preferences updated",
          duration: 2000,
        });
      } catch (err) {
        console.error("Error updating preferences:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to update notification preferences",
        });
      }
    },
    [userId, useMockData, toast]
  );

  const createNotification = useCallback(
    async (type: NotificationType, data: Record<string, unknown> = {}) => {
      try {
        if (!useMockData) {
          const notification = await NotificationService.createNotification(
            userId,
            type,
            data
          );
          setNotifications((prev) => [notification, ...prev]);
        }
      } catch (err) {
        console.error("Error creating notification:", err);
      }
    },
    [userId, useMockData]
  );

  const refresh = useCallback(() => {
    return loadNotifications();
  }, [loadNotifications]);

  // Calculate unread count
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Auto-load data on mount
  useEffect(() => {
    if (autoLoad && userId) {
      loadNotifications();
      loadPreferences();
    }
  }, [userId, autoLoad, loadNotifications, loadPreferences]);

  // Set up real-time updates
  useEffect(() => {
    if (!realTimeUpdates || !userId || useMockData) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on("broadcast", { event: "new_notification" }, (payload) => {
        setNotifications((prev) => [payload.payload, ...prev]);

        // Show toast for new notification
        toast({
          title: payload.payload.title,
          description: payload.payload.message,
          duration: 5000,
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, realTimeUpdates, useMockData, toast]);

  return {
    // Data
    notifications,
    unreadCount,
    preferences,

    // State
    loading,
    error,

    // Actions
    loadNotifications,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    updatePreferences,
    createNotification,
    refresh,
  };
}
