import { useState, useEffect, useCallback } from "react";
import notificationHandler, {
  NotificationData,
} from "../services/notificationHandler";

export interface UseNotificationHandlerReturn {
  notifications: NotificationData[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  createTestNotification: () => Promise<void>;
  isLoading: boolean;
}

export const useNotificationHandler = (): UseNotificationHandlerReturn => {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Update state when notification history changes
  const updateNotificationState = useCallback(() => {
    setNotifications(notificationHandler.getNotificationHistory());
    setUnreadCount(notificationHandler.getUnreadCount());
  }, []);

  useEffect(() => {
    // Initial load
    updateNotificationState();

    // Set up event listeners
    const unsubscribeReceived = notificationHandler.addEventListener(
      "received",
      (notification) => {
        console.log("Notification received:", notification);
        updateNotificationState();
      }
    );

    const unsubscribeTapped = notificationHandler.addEventListener(
      "tapped",
      (notification) => {
        console.log("Notification tapped:", notification);
        updateNotificationState();
      }
    );

    const unsubscribeHistoryUpdated = notificationHandler.addEventListener(
      "historyUpdated",
      () => {
        updateNotificationState();
      }
    );

    // Handle app launch from notification
    notificationHandler.handleAppLaunchFromNotification();

    // Cleanup listeners on unmount
    return () => {
      unsubscribeReceived();
      unsubscribeTapped();
      unsubscribeHistoryUpdated();
    };
  }, [updateNotificationState]);

  const markAsRead = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      await notificationHandler.markAsRead(id);
    } catch (error) {
      console.error("Error marking notification as read:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setIsLoading(true);
    try {
      await notificationHandler.markAllAsRead();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      await notificationHandler.deleteNotification(id);
    } catch (error) {
      console.error("Error deleting notification:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      await notificationHandler.clearHistory();
    } catch (error) {
      console.error("Error clearing notification history:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createTestNotification = useCallback(async () => {
    try {
      await notificationHandler.createTestNotification();
    } catch (error) {
      console.error("Error creating test notification:", error);
    }
  }, []);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearHistory,
    createTestNotification,
    isLoading,
  };
};
