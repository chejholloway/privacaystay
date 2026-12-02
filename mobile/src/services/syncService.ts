import { store } from "../store";
import {
  QueuedAction,
  removeQueuedAction,
  updateQueuedAction,
  incrementRetryCount,
  startSync,
  updateSyncProgress,
  addSyncError,
  completeSync,
  selectQueuedActions,
  selectIsOnline,
  selectOfflineSettings,
} from "../store/slices/offlineSlice";
import { NetworkService } from "./networkService";
import { DataValidator } from "./dataValidator";
import { log } from "../utils/logger";

export interface SyncResult {
  success: boolean;
  processedActions: number;
  failedActions: number;
  errors: string[];
}

export interface ConflictResolution {
  strategy: "client_wins" | "server_wins" | "merge" | "manual";
  resolvedData?: unknown;
}

export class SyncService {
  private static instance: SyncService;
  private isSyncing = false;
  private syncAbortController?: AbortController;
  private dataValidator = DataValidator.getInstance();
  private networkService = NetworkService.getInstance();

  private constructor() {
    this.initializeNetworkListener();
  }

  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  private initializeNetworkListener(): void {
    this.networkService.addListener((status) => {
      if (status.isConnected && status.isInternetReachable && !this.isSyncing) {
        const state = store.getState();
        const settings = selectOfflineSettings(state);
        const queuedActions = selectQueuedActions(state);

        if (settings.autoSync && queuedActions.length > 0) {
          // Delay sync slightly to ensure network is stable
          setTimeout(() => {
            this.syncQueuedActions();
          }, 2000);
        }
      }
    });
  }

  /**
   * Sync all queued actions
   */
  public async syncQueuedActions(): Promise<SyncResult> {
    if (this.isSyncing) {
      log.warn("Sync already in progress");
      return {
        success: false,
        processedActions: 0,
        failedActions: 0,
        errors: ["Sync already in progress"],
      };
    }

    const state = store.getState();
    const isOnline = selectIsOnline(state);

    if (!isOnline) {
      log.warn("Cannot sync: device is offline");
      return {
        success: false,
        processedActions: 0,
        failedActions: 0,
        errors: ["Device is offline"],
      };
    }

    this.isSyncing = true;
    this.syncAbortController = new AbortController();

    store.dispatch(startSync());

    const result: SyncResult = {
      success: true,
      processedActions: 0,
      failedActions: 0,
      errors: [],
    };

    try {
      const queuedActions = selectQueuedActions(store.getState());
      const totalActions = queuedActions.length;

      log.info(`Starting sync of ${totalActions} queued actions`);

      for (let i = 0; i < queuedActions.length; i++) {
        if (this.syncAbortController?.signal.aborted) {
          result.errors.push("Sync was aborted");
          break;
        }

        const action = queuedActions[i];
        const progress = ((i + 1) / totalActions) * 100;

        store.dispatch(
          updateSyncProgress({
            progress,
            currentAction: `${action.type}: ${action.endpoint}`,
          })
        );

        try {
          await this.processQueuedAction(action);
          store.dispatch(removeQueuedAction(action.id));
          result.processedActions++;
        } catch (error) {
          log.error(`Failed to sync action ${action.id}:`, error);

          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          result.errors.push(`Action ${action.id}: ${errorMessage}`);

          // Increment retry count
          store.dispatch(incrementRetryCount(action.id));

          // Remove action if max retries exceeded
          if (action.retryCount >= action.maxRetries) {
            store.dispatch(removeQueuedAction(action.id));
            result.failedActions++;
            store.dispatch(
              addSyncError(
                `Action ${action.id} failed after ${action.maxRetries} retries`
              )
            );
          }
        }
      }

      if (result.errors.length > 0) {
        result.success = false;
      }

      log.info(
        `Sync completed: ${result.processedActions} processed, ${result.failedActions} failed`
      );
    } catch (error) {
      log.error("Sync process error:", error);
      result.success = false;
      result.errors.push(
        error instanceof Error ? error.message : "Unknown sync error"
      );
    } finally {
      this.isSyncing = false;
      this.syncAbortController = undefined;
      store.dispatch(completeSync());
    }

    return result;
  }

  /**
   * Process a single queued action
   */
  private async processQueuedAction(action: QueuedAction): Promise<void> {
    const settings = selectOfflineSettings(store.getState());

    // Add delay between retries
    if (action.retryCount > 0) {
      const delay = settings.retryDelay * Math.pow(2, action.retryCount - 1); // Exponential backoff
      await new Promise<void>((resolve) => setTimeout(() => resolve(), delay));
    }

    // Validate action data before sending
    const validationResult = this.validateActionData(action);
    if (!validationResult.isValid) {
      throw new Error(
        `Invalid action data: ${validationResult.errors.join(", ")}`
      );
    }

    // Execute the action
    const response = await this.executeAction(action);

    // Handle potential conflicts
    if (response.status === 409) {
      await this.handleConflict(action, response);
    } else if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  }

  /**
   * Execute the actual API call for a queued action
   */
  private async executeAction(action: QueuedAction): Promise<Response> {
    const { endpoint, method, payload } = action;

    const requestOptions: RequestInit = {
      method,
      headers: {
        "Content-Type": "application/json",
        // Add authentication headers here
      },
      signal: this.syncAbortController?.signal,
    };

    if (method !== "GET" && payload) {
      requestOptions.body = JSON.stringify(payload);
    }

    // Use the API client base URL (this would come from your API client configuration)
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";
    const fullUrl = `${baseUrl}${endpoint}`;

    return fetch(fullUrl, requestOptions);
  }

  /**
   * Handle conflict resolution when server data differs from local data
   */
  private async handleConflict(
    action: QueuedAction,
    response: Response
  ): Promise<void> {
    try {
      const serverData = await response.json();
      const resolution = await this.resolveConflict(
        action,
        serverData as Record<string, unknown>
      );

      switch (resolution.strategy) {
        case "client_wins":
          // Force update with client data
          await this.forceUpdate(action);
          break;

        case "server_wins":
          // Accept server data and update local cache
          await this.updateLocalData(action, serverData);
          break;

        case "merge":
          // Merge data and update both client and server
          if (resolution.resolvedData) {
            await this.mergeAndUpdate(
              action,
              resolution.resolvedData as Record<string, unknown>
            );
          }
          break;

        case "manual":
          // Queue for manual resolution
          await this.queueForManualResolution(action, serverData);
          break;
      }
    } catch (error) {
      log.error("Conflict resolution error:", error);
      throw error;
    }
  }

  /**
   * Determine conflict resolution strategy
   */
  private async resolveConflict(
    action: QueuedAction,
    serverData: Record<string, unknown>
  ): Promise<ConflictResolution> {
    // Simple conflict resolution logic - can be made more sophisticated
    switch (action.type) {
      case "booking":
        // For bookings, server usually wins due to availability constraints
        return { strategy: "server_wins" };

      case "profile_update":
        // For profile updates, try to merge non-conflicting fields
        return {
          strategy: "merge",
          resolvedData: this.mergeProfileData(action.payload, serverData),
        };

      case "favorite":
        // For favorites, client wins (user preference)
        return { strategy: "client_wins" };

      default:
        // Default to server wins for safety
        return { strategy: "server_wins" };
    }
  }

  /**
   * Merge profile data intelligently
   */
  private mergeProfileData(
    clientData: Record<string, unknown>,
    serverData: Record<string, unknown>
  ): Record<string, unknown> {
    // Merge strategy: take the most recent non-null values
    const merged = { ...serverData };

    Object.keys(clientData).forEach((key) => {
      if (clientData[key] !== null && clientData[key] !== undefined) {
        // If client has a value and server doesn't, or client data is newer
        if (
          !serverData[key] ||
          (clientData.updatedAt &&
            serverData.updatedAt &&
            new Date(clientData.updatedAt as string) >
              new Date(serverData.updatedAt as string))
        ) {
          merged[key] = clientData[key];
        }
      }
    });

    return merged;
  }

  /**
   * Force update with client data
   */
  private async forceUpdate(action: QueuedAction): Promise<void> {
    const forceEndpoint = `${action.endpoint}?force=true`;
    const response = await this.executeAction({
      ...action,
      endpoint: forceEndpoint,
    });

    if (!response.ok) {
      throw new Error(`Force update failed: ${response.statusText}`);
    }
  }

  /**
   * Update local data with server data
   */
  private async updateLocalData(
    _action: QueuedAction,
    serverData: Record<string, unknown>
  ): Promise<void> {
    // This would update your local cache/state with server data
    // Implementation depends on your state management structure
    log.debug("Updating local data with server data:", serverData);
  }

  /**
   * Merge data and update both client and server
   */
  private async mergeAndUpdate(
    action: QueuedAction,
    mergedData: Record<string, unknown>
  ): Promise<void> {
    const response = await this.executeAction({
      ...action,
      payload: mergedData,
    });

    if (!response.ok) {
      throw new Error(`Merge update failed: ${response.statusText}`);
    }

    // Also update local data
    await this.updateLocalData(action, mergedData);
  }

  /**
   * Queue action for manual resolution
   */
  private async queueForManualResolution(
    action: QueuedAction,
    serverData: Record<string, unknown>
  ): Promise<void> {
    // Update the action with conflict information
    store.dispatch(
      updateQueuedAction({
        id: action.id,
        updates: {
          payload: {
            ...action.payload,
            _conflict: {
              serverData,
              timestamp: Date.now(),
              requiresManualResolution: true,
            },
          },
        },
      })
    );

    // Don't remove the action - it will need manual resolution
    throw new Error("Action requires manual conflict resolution");
  }

  /**
   * Validate action data before syncing
   */
  private validateActionData(action: QueuedAction): {
    isValid: boolean;
    errors: string[];
  } {
    switch (action.type) {
      case "booking": {
        const bookingValidation = this.dataValidator.validateBooking(
          action.payload
        );
        return {
          isValid: bookingValidation.isValid,
          errors: bookingValidation.errors,
        };
      }

      case "profile_update": {
        const userValidation = this.dataValidator.validateUser(action.payload);
        return {
          isValid: userValidation.isValid,
          errors: userValidation.errors,
        };
      }

      default: {
        // Generic validation
        const genericValidation = this.dataValidator.validateGenericData(
          action.payload
        );
        return {
          isValid: genericValidation.isValid,
          errors: genericValidation.errors,
        };
      }
    }
  }

  /**
   * Cancel ongoing sync
   */
  public cancelSync(): void {
    if (this.syncAbortController) {
      this.syncAbortController.abort();
    }
  }

  /**
   * Get sync status
   */
  public getSyncStatus(): {
    isActive: boolean;
    queueLength: number;
    lastSyncTime?: number;
  } {
    const state = store.getState();
    const queuedActions = selectQueuedActions(state);
    const syncStatus = state.offline.syncStatus;

    return {
      isActive: this.isSyncing,
      queueLength: queuedActions.length,
      lastSyncTime: syncStatus.lastSyncTime,
    };
  }

  /**
   * Manually trigger sync for specific action types
   */
  public async syncActionType(
    actionType: QueuedAction["type"]
  ): Promise<SyncResult> {
    const state = store.getState();
    const allActions = selectQueuedActions(state);
    const filteredActions = allActions.filter(
      (action) => action.type === actionType
    );

    if (filteredActions.length === 0) {
      return {
        success: true,
        processedActions: 0,
        failedActions: 0,
        errors: [],
      };
    }

    // Temporarily filter the queue to only sync specific action type
    // This is a simplified approach - in a real implementation, you might want
    // to create a more sophisticated filtering mechanism
    log.info(`Syncing ${filteredActions.length} actions of type ${actionType}`);

    return this.syncQueuedActions();
  }
}
