import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Alert } from "react-native";
import {
  selectIsOnline,
  selectQueuedActionsCount,
  selectSyncStatus,
  selectNetworkStatus,
} from "../store/slices/offlineSlice";
import { useOfflineActions } from "./useOfflineActions";
import { log } from "../utils/logger";

export interface OfflineUIState {
  showOfflineIndicator: boolean;
  showSyncProgress: boolean;
  showOfflineBanner: boolean;
  offlineMessage: string;
  canPerformAction: boolean;
}

export const useOfflineUI = () => {
  const isOnline = useSelector(selectIsOnline);
  const queuedActionsCount = useSelector(selectQueuedActionsCount);
  const syncStatus = useSelector(selectSyncStatus);
  const networkStatus = useSelector(selectNetworkStatus);

  const { triggerSync } = useOfflineActions();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [lastOfflineTime, setLastOfflineTime] = useState<number | null>(null);

  // Reset banner dismissal when going online
  useEffect(() => {
    if (isOnline) {
      setBannerDismissed(false);
    } else {
      setLastOfflineTime(Date.now());
    }
  }, [isOnline]);

  const getOfflineMessage = useCallback(() => {
    if (isOnline) {
      if (queuedActionsCount > 0) {
        return `${queuedActionsCount} actions pending sync`;
      }
      return "";
    }

    if (queuedActionsCount > 0) {
      return `You're offline. ${queuedActionsCount} actions will sync when connected.`;
    }

    return "You're offline. Some features may be limited.";
  }, [isOnline, queuedActionsCount]);

  const getUIState = useCallback((): OfflineUIState => {
    return {
      showOfflineIndicator: !isOnline || queuedActionsCount > 0,
      showSyncProgress: syncStatus.isActive,
      showOfflineBanner: !isOnline && !bannerDismissed,
      offlineMessage: getOfflineMessage(),
      canPerformAction: isOnline || networkStatus.isConnected,
    };
  }, [
    isOnline,
    queuedActionsCount,
    syncStatus.isActive,
    bannerDismissed,
    getOfflineMessage,
    networkStatus.isConnected,
  ]);

  const dismissOfflineBanner = useCallback(() => {
    setBannerDismissed(true);
  }, []);

  const showOfflineAlert = useCallback((actionName: string = "action") => {
    Alert.alert(
      "No Internet Connection",
      `This ${actionName} requires an internet connection. It will be queued and executed when you're back online.`,
      [
        { text: "OK", style: "default" },
        {
          text: "View Queue",
          style: "default",
          onPress: () => {
            // This would navigate to the offline status screen
            log.debug("Navigate to offline status screen");
          },
        },
      ]
    );
  }, []);

  const showSyncAlert = useCallback(() => {
    if (!isOnline) {
      Alert.alert(
        "No Internet Connection",
        "Please check your internet connection and try again.",
        [{ text: "OK", style: "default" }]
      );
      return;
    }

    if (queuedActionsCount === 0) {
      Alert.alert("Nothing to Sync", "All your data is already synced.", [
        { text: "OK", style: "default" },
      ]);
      return;
    }

    Alert.alert("Sync Data", `Sync ${queuedActionsCount} pending actions?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sync",
        style: "default",
        onPress: triggerSync,
      },
    ]);
  }, [isOnline, queuedActionsCount, triggerSync]);

  const handleOfflineAction = useCallback(
    (actionName: string, onProceed?: () => void) => {
      if (isOnline) {
        onProceed?.();
        return;
      }

      Alert.alert(
        "Offline Action",
        `You're offline. This ${actionName} will be queued and executed when you're back online.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Queue Action",
            style: "default",
            onPress: onProceed,
          },
        ]
      );
    },
    [isOnline]
  );

  const getConnectionQuality = useCallback(() => {
    if (!networkStatus.isConnected) return "offline";
    if (!networkStatus.isInternetReachable) return "no-internet";
    if (networkStatus.type === "wifi") return "excellent";
    if (networkStatus.type === "cellular") {
      // This is a simplified check - in reality you'd want to check signal strength
      return "good";
    }
    return "unknown";
  }, [networkStatus]);

  const shouldShowOfflineFeatures = useCallback(() => {
    return !isOnline || queuedActionsCount > 0 || syncStatus.errors.length > 0;
  }, [isOnline, queuedActionsCount, syncStatus.errors.length]);

  const getOfflineDuration = useCallback(() => {
    if (isOnline || !lastOfflineTime) return null;
    return Date.now() - lastOfflineTime;
  }, [isOnline, lastOfflineTime]);

  const formatOfflineDuration = useCallback(() => {
    const duration = getOfflineDuration();
    if (!duration) return null;

    const minutes = Math.floor(duration / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h offline`;
    if (hours > 0) return `${hours}h ${minutes % 60}m offline`;
    if (minutes > 0) return `${minutes}m offline`;
    return "Just went offline";
  }, [getOfflineDuration]);

  return {
    // State
    ...getUIState(),
    connectionQuality: getConnectionQuality(),
    offlineDuration: getOfflineDuration(),
    offlineDurationText: formatOfflineDuration(),
    shouldShowOfflineFeatures: shouldShowOfflineFeatures(),

    // Actions
    dismissOfflineBanner,
    showOfflineAlert,
    showSyncAlert,
    handleOfflineAction,
    triggerSync,

    // Raw state for advanced usage
    isOnline,
    queuedActionsCount,
    syncStatus,
    networkStatus,
  };
};
