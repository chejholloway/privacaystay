import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { NotificationPreferences } from "../../services/notificationService";

export interface NotificationState {
  hasPermission: boolean;
  preferences: NotificationPreferences;
  pushToken: string | null;
  isInitialized: boolean;
  lastTokenUpdate: number | null;
}

const initialState: NotificationState = {
  hasPermission: false,
  preferences: {
    bookingUpdates: true,
    messages: true,
    paymentConfirmations: true,
    marketingUpdates: false,
    soundEnabled: true,
    vibrationEnabled: true,
  },
  pushToken: null,
  isInitialized: false,
  lastTokenUpdate: null,
};

const notificationSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    setNotificationPermission: (state, action: PayloadAction<boolean>) => {
      state.hasPermission = action.payload;
    },

    updateNotificationPreferences: (
      state,
      action: PayloadAction<Partial<NotificationPreferences>>
    ) => {
      state.preferences = { ...state.preferences, ...action.payload };
    },

    setPushToken: (state, action: PayloadAction<string | null>) => {
      state.pushToken = action.payload;
      state.lastTokenUpdate = action.payload ? Date.now() : null;
    },

    setNotificationInitialized: (state, action: PayloadAction<boolean>) => {
      state.isInitialized = action.payload;
    },

    resetNotificationState: (state) => {
      state.hasPermission = false;
      state.pushToken = null;
      state.isInitialized = false;
      state.lastTokenUpdate = null;
      // Keep preferences as they are user settings
    },

    // Bulk update for initialization
    initializeNotificationState: (
      state,
      action: PayloadAction<{
        hasPermission: boolean;
        preferences?: Partial<NotificationPreferences>;
        pushToken?: string | null;
      }>
    ) => {
      const { hasPermission, preferences, pushToken } = action.payload;
      state.hasPermission = hasPermission;
      if (preferences) {
        state.preferences = { ...state.preferences, ...preferences };
      }
      if (pushToken !== undefined) {
        state.pushToken = pushToken;
        state.lastTokenUpdate = pushToken ? Date.now() : null;
      }
      state.isInitialized = true;
    },
  },
});

export const {
  setNotificationPermission,
  updateNotificationPreferences,
  setPushToken,
  setNotificationInitialized,
  resetNotificationState,
  initializeNotificationState,
} = notificationSlice.actions;

export default notificationSlice.reducer;
