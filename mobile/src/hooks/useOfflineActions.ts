import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../store";
import {
  queueAction,
  removeQueuedAction,
  clearQueue,
  clearFailedActions,
  selectQueuedActions,
  selectQueuedActionsCount,
  selectHighPriorityActions,
  selectIsOnline,
  selectSyncStatus,
  QueuedAction,
} from "../store/slices/offlineSlice";
import { SyncService } from "../services/syncService";
import { log } from "../utils/logger";

export interface OfflineActionOptions {
  priority?: "low" | "medium" | "high";
  maxRetries?: number;
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
}

export const useOfflineActions = () => {
  const dispatch = useDispatch();
  const syncService = SyncService.getInstance();

  const queuedActions = useSelector(selectQueuedActions);
  const queuedActionsCount = useSelector(selectQueuedActionsCount);
  const highPriorityActions = useSelector(selectHighPriorityActions);
  const isOnline = useSelector(selectIsOnline);
  const syncStatus = useSelector(selectSyncStatus);

  /**
   * Queue an action for offline execution
   */
  const queueOfflineAction = useCallback(
    (
      type: QueuedAction["type"],
      payload: Record<string, unknown>,
      options: OfflineActionOptions
    ) => {
      const action = {
        type,
        payload,
        endpoint: options.endpoint,
        method: options.method,
        priority: options.priority || "medium",
        maxRetries: options.maxRetries || 3,
      };

      dispatch(queueAction(action));

      log.info(`Queued offline action: ${type} - ${options.endpoint}`);

      // If online and auto-sync is enabled, try to sync immediately for high priority actions
      if (isOnline && options.priority === "high") {
        setTimeout(() => {
          syncService.syncQueuedActions();
        }, 100);
      }
    },
    [dispatch, isOnline, syncService]
  );

  /**
   * Queue a booking action
   */
  const queueBookingAction = useCallback(
    (
      bookingData: Record<string, unknown>,
      method: "POST" | "PUT" | "DELETE" = "POST"
    ) => {
      const endpoint =
        method === "POST" ? "/api/bookings" : `/api/bookings/${bookingData.id}`;

      queueOfflineAction("booking", bookingData, {
        endpoint,
        method,
        priority: "high", // Bookings are high priority
        maxRetries: 5, // More retries for critical actions
      });
    },
    [queueOfflineAction]
  );

  /**
   * Queue a message action
   */
  const queueMessageAction = useCallback(
    (messageData: Record<string, unknown>, conversationId: string) => {
      queueOfflineAction("message", messageData, {
        endpoint: `/api/conversations/${conversationId}/messages`,
        method: "POST",
        priority: "medium",
      });
    },
    [queueOfflineAction]
  );

  /**
   * Queue a profile update action
   */
  const queueProfileUpdateAction = useCallback(
    (profileData: Record<string, unknown>, userId: string) => {
      queueOfflineAction("profile_update", profileData, {
        endpoint: `/api/users/${userId}`,
        method: "PUT",
        priority: "medium",
      });
    },
    [queueOfflineAction]
  );

  /**
   * Queue a favorite action
   */
  const queueFavoriteAction = useCallback(
    (propertyId: string, isFavorite: boolean) => {
      const method = isFavorite ? "POST" : "DELETE";
      const endpoint = isFavorite
        ? "/api/favorites"
        : `/api/favorites/${propertyId}`;

      queueOfflineAction(
        "favorite",
        { propertyId },
        {
          endpoint,
          method,
          priority: "low", // Favorites are low priority
        }
      );
    },
    [queueOfflineAction]
  );

  /**
   * Queue a review action
   */
  const queueReviewAction = useCallback(
    (reviewData: Record<string, unknown>, propertyId: string) => {
      queueOfflineAction("review", reviewData, {
        endpoint: `/api/properties/${propertyId}/reviews`,
        method: "POST",
        priority: "medium",
      });
    },
    [queueOfflineAction]
  );

  /**
   * Remove a specific queued action
   */
  const removeAction = useCallback(
    (actionId: string) => {
      dispatch(removeQueuedAction(actionId));
    },
    [dispatch]
  );

  /**
   * Clear all queued actions
   */
  const clearAllActions = useCallback(() => {
    dispatch(clearQueue());
  }, [dispatch]);

  /**
   * Clear only failed actions (those that exceeded max retries)
   */
  const clearFailedActionsOnly = useCallback(() => {
    dispatch(clearFailedActions());
  }, [dispatch]);

  /**
   * Manually trigger sync
   */
  const triggerSync = useCallback(async () => {
    if (!isOnline) {
      log.warn("Cannot sync: device is offline");
      return { success: false, error: "Device is offline" };
    }

    try {
      const result = await syncService.syncQueuedActions();
      return { success: result.success, result };
    } catch (error) {
      log.error("Manual sync failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }, [isOnline, syncService]);

  /**
   * Sync specific action type
   */
  const syncActionType = useCallback(
    async (actionType: QueuedAction["type"]) => {
      if (!isOnline) {
        return { success: false, error: "Device is offline" };
      }

      try {
        const result = await syncService.syncActionType(actionType);
        return { success: result.success, result };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    },
    [isOnline, syncService]
  );

  /**
   * Get actions by type
   */
  const getActionsByType = useCallback(
    (type: QueuedAction["type"]) => {
      return queuedActions.filter((action) => action.type === type);
    },
    [queuedActions]
  );

  /**
   * Get failed actions (those that exceeded max retries)
   */
  const getFailedActions = useCallback(() => {
    return queuedActions.filter(
      (action) => action.retryCount >= action.maxRetries
    );
  }, [queuedActions]);

  /**
   * Get pending actions (those that haven't exceeded max retries)
   */
  const getPendingActions = useCallback(() => {
    return queuedActions.filter(
      (action) => action.retryCount < action.maxRetries
    );
  }, [queuedActions]);

  /**
   * Check if a specific action type is queued
   */
  const hasQueuedAction = useCallback(
    (
      type: QueuedAction["type"],
      predicate?: (action: QueuedAction) => boolean
    ) => {
      const actionsOfType = getActionsByType(type);
      return predicate
        ? actionsOfType.some(predicate)
        : actionsOfType.length > 0;
    },
    [getActionsByType]
  );

  return {
    // State
    queuedActions,
    queuedActionsCount,
    highPriorityActions,
    isOnline,
    syncStatus,

    // Action queueing
    queueOfflineAction,
    queueBookingAction,
    queueMessageAction,
    queueProfileUpdateAction,
    queueFavoriteAction,
    queueReviewAction,

    // Queue management
    removeAction,
    clearAllActions,
    clearFailedActionsOnly,

    // Synchronization
    triggerSync,
    syncActionType,

    // Utilities
    getActionsByType,
    getFailedActions,
    getPendingActions,
    hasQueuedAction,
  };
};
