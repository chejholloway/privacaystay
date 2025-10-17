import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { NetworkStatus } from "../../services/networkService";

export interface QueuedAction {
  id: string;
  type:
    | "booking"
    | "message"
    | "profile_update"
    | "property_update"
    | "favorite"
    | "review";
  payload: Record<string, unknown>;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  priority: "low" | "medium" | "high";
}

export interface SyncStatus {
  isActive: boolean;
  progress: number;
  currentAction?: string;
  lastSyncTime?: number;
  errors: string[];
}

export interface OfflineState {
  networkStatus: NetworkStatus;
  queuedActions: QueuedAction[];
  syncStatus: SyncStatus;
  cacheStats: {
    totalEntries: number;
    totalSize: number;
    lastCleanup?: number;
  };
  settings: {
    autoSync: boolean;
    syncOnWifiOnly: boolean;
    maxRetries: number;
    retryDelay: number;
  };
}

const initialState: OfflineState = {
  networkStatus: {
    isConnected: false,
    isInternetReachable: false,
    type: "unknown",
  },
  queuedActions: [],
  syncStatus: {
    isActive: false,
    progress: 0,
    errors: [],
  },
  cacheStats: {
    totalEntries: 0,
    totalSize: 0,
  },
  settings: {
    autoSync: true,
    syncOnWifiOnly: false,
    maxRetries: 3,
    retryDelay: 1000,
  },
};

const offlineSlice = createSlice({
  name: "offline",
  initialState,
  reducers: {
    updateNetworkStatus: (state, action: PayloadAction<NetworkStatus>) => {
      state.networkStatus = action.payload;
    },

    queueAction: (
      state,
      action: PayloadAction<
        Omit<QueuedAction, "id" | "timestamp" | "retryCount">
      >
    ) => {
      const queuedAction: QueuedAction = {
        ...action.payload,
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        retryCount: 0,
      };

      // Add to queue with priority ordering
      const insertIndex = state.queuedActions.findIndex(
        (item) => item.priority === "low" && queuedAction.priority !== "low"
      );

      if (insertIndex === -1) {
        state.queuedActions.push(queuedAction);
      } else {
        state.queuedActions.splice(insertIndex, 0, queuedAction);
      }
    },

    removeQueuedAction: (state, action: PayloadAction<string>) => {
      state.queuedActions = state.queuedActions.filter(
        (queuedAction) => queuedAction.id !== action.payload
      );
    },

    updateQueuedAction: (
      state,
      action: PayloadAction<{ id: string; updates: Partial<QueuedAction> }>
    ) => {
      const index = state.queuedActions.findIndex(
        (item) => item.id === action.payload.id
      );
      if (index !== -1) {
        state.queuedActions[index] = {
          ...state.queuedActions[index],
          ...action.payload.updates,
        };
      }
    },

    incrementRetryCount: (state, action: PayloadAction<string>) => {
      const index = state.queuedActions.findIndex(
        (item) => item.id === action.payload
      );
      if (index !== -1) {
        state.queuedActions[index].retryCount += 1;
      }
    },

    clearQueue: (state) => {
      state.queuedActions = [];
    },

    clearFailedActions: (state) => {
      state.queuedActions = state.queuedActions.filter(
        (action) => action.retryCount < action.maxRetries
      );
    },

    startSync: (state) => {
      state.syncStatus.isActive = true;
      state.syncStatus.progress = 0;
      state.syncStatus.errors = [];
    },

    updateSyncProgress: (
      state,
      action: PayloadAction<{ progress: number; currentAction?: string }>
    ) => {
      state.syncStatus.progress = action.payload.progress;
      if (action.payload.currentAction) {
        state.syncStatus.currentAction = action.payload.currentAction;
      }
    },

    addSyncError: (state, action: PayloadAction<string>) => {
      state.syncStatus.errors.push(action.payload);
    },

    completeSync: (state) => {
      state.syncStatus.isActive = false;
      state.syncStatus.progress = 100;
      state.syncStatus.lastSyncTime = Date.now();
      state.syncStatus.currentAction = undefined;
    },

    updateCacheStats: (
      state,
      action: PayloadAction<Partial<OfflineState["cacheStats"]>>
    ) => {
      state.cacheStats = { ...state.cacheStats, ...action.payload };
    },

    updateSettings: (
      state,
      action: PayloadAction<Partial<OfflineState["settings"]>>
    ) => {
      state.settings = { ...state.settings, ...action.payload };
    },

    resetOfflineState: () => initialState,
  },
});

export const {
  updateNetworkStatus,
  queueAction,
  removeQueuedAction,
  updateQueuedAction,
  incrementRetryCount,
  clearQueue,
  clearFailedActions,
  startSync,
  updateSyncProgress,
  addSyncError,
  completeSync,
  updateCacheStats,
  updateSettings,
  resetOfflineState,
} = offlineSlice.actions;

export default offlineSlice.reducer;

// Selectors
export const selectNetworkStatus = (state: { offline: OfflineState }) =>
  state.offline.networkStatus;
export const selectIsOnline = (state: { offline: OfflineState }) =>
  state.offline.networkStatus.isConnected &&
  state.offline.networkStatus.isInternetReachable;
export const selectIsOffline = (state: { offline: OfflineState }) =>
  !selectIsOnline(state);
export const selectQueuedActions = (state: { offline: OfflineState }) =>
  state.offline.queuedActions;
export const selectQueuedActionsCount = (state: { offline: OfflineState }) =>
  state.offline.queuedActions.length;
export const selectHighPriorityActions = (state: { offline: OfflineState }) =>
  state.offline.queuedActions.filter((action) => action.priority === "high");
export const selectSyncStatus = (state: { offline: OfflineState }) =>
  state.offline.syncStatus;
export const selectCacheStats = (state: { offline: OfflineState }) =>
  state.offline.cacheStats;
export const selectOfflineSettings = (state: { offline: OfflineState }) =>
  state.offline.settings;
