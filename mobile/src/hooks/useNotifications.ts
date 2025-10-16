import { useState, useEffect, useCallback } from "react";
import * as Notifications from "expo-notifications";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
  updateNotificationPreferences,
  setNotificationPermission,
} from "../store/slices/notificationSlice";
import notificationService, {
  NotificationPreferences,
  PushToken,
} from "../services/notificationService";

export interface UseNotificationsReturn {
  // Permission state
  hasPermission: boolean;
  permissionStatus: Notifications.PermissionStatus | null;

  // Token management
  pushToken: string | null;
  pushTokenWithDevice: PushToken | null;

  // Preferences
  preferences: NotificationPreferences;

  // Actions
  requestPermissions: () => Promise<boolean>;
  updatePreferences: (
    preferences: Partial<NotificationPreferences>
  ) => Promise<void>;
  refreshToken: () => Promise<void>;
  openSettings: () => Promise<void>;

  // Local notifications
  scheduleNotification: (
    title: string,
    body: string,
    data?: any
  ) => Promise<string>;
  cancelNotification: (id: string) => Promise<void>;

  // State
  isLoading: boolean;
  error: string | null;
}

export const useNotifications = (): UseNotificationsReturn => {
  const dispatch = useAppDispatch();
  const notificationState = useAppSelector((state) => state.notifications);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] =
    useState<Notifications.PermissionStatus | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [pushTokenWithDevice, setPushTokenWithDevice] =
    useState<PushToken | null>(null);

  // Initialize notifications on mount
  useEffect(() => {
    initializeNotifications();
  }, []);

  const initializeNotifications = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Initialize the notification service
      const success = await notificationService.initialize();

      if (success) {
        // Get permission status
        const status = await notificationService.getPermissionStatus();
        setPermissionStatus(status);
        dispatch(setNotificationPermission(status === "granted"));

        // Get push token
        const token = await notificationService.loadPushToken();
        setPushToken(token);

        if (token) {
          const tokenWithDevice =
            await notificationService.getPushTokenWithDeviceInfo();
          setPushTokenWithDevice(tokenWithDevice);
        }
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to initialize notifications";
      setError(errorMessage);
      console.error("Notification initialization error:", err);
    } finally {
      setIsLoading(false);
    }
  }, [dispatch]);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const granted = await notificationService.requestPermissions();

      if (granted) {
        const token = await notificationService.registerForPushNotifications();
        if (token) {
          setPushToken(token);
          const tokenWithDevice =
            await notificationService.getPushTokenWithDeviceInfo();
          setPushTokenWithDevice(tokenWithDevice);
        }
      }

      const status = await notificationService.getPermissionStatus();
      setPermissionStatus(status);
      dispatch(setNotificationPermission(granted));

      return granted;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to request permissions";
      setError(errorMessage);
      console.error("Permission request error:", err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [dispatch]);

  const updatePreferences = useCallback(
    async (newPreferences: Partial<NotificationPreferences>) => {
      setIsLoading(true);
      setError(null);

      try {
        await notificationService.updatePreferences(newPreferences);
        dispatch(updateNotificationPreferences(newPreferences));
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to update preferences";
        setError(errorMessage);
        console.error("Preferences update error:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [dispatch]
  );

  const refreshToken = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = await notificationService.registerForPushNotifications();
      if (token) {
        setPushToken(token);
        const tokenWithDevice =
          await notificationService.getPushTokenWithDeviceInfo();
        setPushTokenWithDevice(tokenWithDevice);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to refresh token";
      setError(errorMessage);
      console.error("Token refresh error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const openSettings = useCallback(async () => {
    try {
      await notificationService.openNotificationSettings();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to open settings";
      setError(errorMessage);
      console.error("Open settings error:", err);
    }
  }, []);

  const scheduleNotification = useCallback(
    async (title: string, body: string, data?: any): Promise<string> => {
      try {
        return await notificationService.scheduleLocalNotification(
          title,
          body,
          data
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to schedule notification";
        setError(errorMessage);
        console.error("Schedule notification error:", err);
        throw err;
      }
    },
    []
  );

  const cancelNotification = useCallback(async (id: string) => {
    try {
      await notificationService.cancelNotification(id);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to cancel notification";
      setError(errorMessage);
      console.error("Cancel notification error:", err);
    }
  }, []);

  return {
    // Permission state
    hasPermission: notificationState.hasPermission,
    permissionStatus,

    // Token management
    pushToken,
    pushTokenWithDevice,

    // Preferences
    preferences: notificationState.preferences,

    // Actions
    requestPermissions,
    updatePreferences,
    refreshToken,
    openSettings,

    // Local notifications
    scheduleNotification,
    cancelNotification,

    // State
    isLoading,
    error,
  };
};
