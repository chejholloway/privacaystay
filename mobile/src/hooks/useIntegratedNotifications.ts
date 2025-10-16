import { useState, useEffect, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { useNotifications } from "./useNotifications";
import { useNotificationHandler } from "./useNotificationHandler";
import backendNotificationService from "../services/backendNotificationService";
import {
  NotificationPreferences,
  NotificationSubscription,
  NotificationHistory,
} from "@vacation-rental/shared-types";
import {
  setPushToken,
  initializeNotificationState,
} from "../store/slices/notificationSlice";

export interface UseIntegratedNotificationsReturn {
  // Local notification state
  hasPermission: boolean;
  pushToken: string | null;
  preferences: NotificationPreferences;
  notifications: any[];
  unreadCount: number;

  // Backend integration state
  subscription: NotificationSubscription | null;
  isBackendConnected: boolean;

  // Actions
  requestPermissions: () => Promise<boolean>;
  updatePreferences: (
    preferences: Partial<NotificationPreferences>
  ) => Promise<void>;
  syncWithBackend: () => Promise<void>;
  getBackendHistory: (
    page?: number,
    limit?: number
  ) => Promise<NotificationHistory | null>;
  sendTestNotification: () => Promise<void>;

  // State
  isLoading: boolean;
  error: string | null;
}

export const useIntegratedNotifications =
  (): UseIntegratedNotificationsReturn => {
    const dispatch = useAppDispatch();
    const { isAuthenticated } = useAppSelector((state) => state.auth);
    const notificationState = useAppSelector((state) => state.notifications);

    // Local notification hooks
    const localNotifications = useNotifications();
    const notificationHandler = useNotificationHandler();

    // Backend integration state
    const [subscription, setSubscription] =
      useState<NotificationSubscription | null>(null);
    const [isBackendConnected, setIsBackendConnected] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Initialize backend integration when user is authenticated
    useEffect(() => {
      if (isAuthenticated && localNotifications.hasPermission) {
        initializeBackendIntegration();
      }
    }, [isAuthenticated, localNotifications.hasPermission]);

    // Sync preferences when they change locally
    useEffect(() => {
      if (isBackendConnected && subscription) {
        syncPreferencesWithBackend(localNotifications.preferences);
      }
    }, [localNotifications.preferences, isBackendConnected, subscription]);

    const initializeBackendIntegration = useCallback(async () => {
      setIsLoading(true);
      setError(null);

      try {
        const success = await backendNotificationService.initialize();
        setIsBackendConnected(success);

        if (success) {
          const currentSubscription =
            backendNotificationService.getCurrentSubscription();
          setSubscription(currentSubscription);

          // Update Redux state with backend data
          if (currentSubscription) {
            dispatch(
              initializeNotificationState({
                hasPermission: true,
                preferences: currentSubscription.preferences,
                pushToken: currentSubscription.pushToken,
              })
            );
          }
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to initialize backend integration";
        setError(errorMessage);
        console.error("Backend integration error:", err);
      } finally {
        setIsLoading(false);
      }
    }, [dispatch]);

    const syncPreferencesWithBackend = useCallback(
      async (preferences: Partial<NotificationPreferences>) => {
        if (!isBackendConnected) return;

        try {
          await backendNotificationService.syncPreferences(preferences);
        } catch (error) {
          console.error("Failed to sync preferences with backend:", error);
        }
      },
      [isBackendConnected]
    );

    const requestPermissions = useCallback(async (): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        // Request local permissions first
        const granted = await localNotifications.requestPermissions();

        if (granted && isAuthenticated) {
          // Initialize backend integration
          await initializeBackendIntegration();
        }

        return granted;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to request permissions";
        setError(errorMessage);
        return false;
      } finally {
        setIsLoading(false);
      }
    }, [localNotifications, isAuthenticated, initializeBackendIntegration]);

    const updatePreferences = useCallback(
      async (newPreferences: Partial<NotificationPreferences>) => {
        setIsLoading(true);
        setError(null);

        try {
          // Update local preferences
          await localNotifications.updatePreferences(newPreferences);

          // Sync with backend if connected
          if (isBackendConnected) {
            const settings =
              await backendNotificationService.updateNotificationSettings(
                newPreferences
              );
            if (settings && settings.subscriptions.length > 0) {
              setSubscription(settings.subscriptions[0]);
            }
          }
        } catch (err) {
          const errorMessage =
            err instanceof Error ? err.message : "Failed to update preferences";
          setError(errorMessage);
        } finally {
          setIsLoading(false);
        }
      },
      [localNotifications, isBackendConnected]
    );

    const syncWithBackend = useCallback(async () => {
      if (!isAuthenticated) return;

      setIsLoading(true);
      setError(null);

      try {
        await initializeBackendIntegration();

        // Sync read status for local notifications
        const readNotifications = notificationHandler.notifications
          .filter((n) => n.read)
          .map((n) => ({ id: n.id, readAt: n.timestamp }));

        if (readNotifications.length > 0) {
          await backendNotificationService.syncReadStatus(readNotifications);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to sync with backend";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    }, [
      isAuthenticated,
      notificationHandler.notifications,
      initializeBackendIntegration,
    ]);

    const getBackendHistory = useCallback(
      async (
        page: number = 1,
        limit: number = 50
      ): Promise<NotificationHistory | null> => {
        if (!isBackendConnected) {
          setError("Backend not connected");
          return null;
        }

        setIsLoading(true);
        setError(null);

        try {
          return await backendNotificationService.getNotificationHistory(
            page,
            limit
          );
        } catch (err) {
          const errorMessage =
            err instanceof Error
              ? err.message
              : "Failed to get backend history";
          setError(errorMessage);
          return null;
        } finally {
          setIsLoading(false);
        }
      },
      [isBackendConnected]
    );

    const sendTestNotification = useCallback(async () => {
      if (!isBackendConnected) {
        // Send local test notification
        await notificationHandler.createTestNotification();
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const success = await backendNotificationService.sendTestNotification();
        if (!success) {
          throw new Error("Failed to send test notification");
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to send test notification";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    }, [isBackendConnected, notificationHandler]);

    // Handle user logout
    useEffect(() => {
      if (!isAuthenticated && isBackendConnected) {
        backendNotificationService.handleLogout().then(() => {
          setIsBackendConnected(false);
          setSubscription(null);
        });
      }
    }, [isAuthenticated, isBackendConnected]);

    return {
      // Local notification state
      hasPermission: localNotifications.hasPermission,
      pushToken: localNotifications.pushToken,
      preferences: localNotifications.preferences,
      notifications: notificationHandler.notifications,
      unreadCount: notificationHandler.unreadCount,

      // Backend integration state
      subscription,
      isBackendConnected,

      // Actions
      requestPermissions,
      updatePreferences,
      syncWithBackend,
      getBackendHistory,
      sendTestNotification,

      // State
      isLoading:
        isLoading ||
        localNotifications.isLoading ||
        notificationHandler.isLoading,
      error: error || localNotifications.error,
    };
  };
