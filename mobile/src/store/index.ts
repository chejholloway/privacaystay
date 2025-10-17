import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import AsyncStorage from "@react-native-async-storage/async-storage";
import authReducer from "./slices/authSlice";
import notificationReducer from "./slices/notificationSlice";
import offlineReducer from "./slices/offlineSlice";

// Redux persist configuration
const persistConfig = {
  key: "root",
  storage: AsyncStorage,
  whitelist: ["notifications", "offline"], // Persist notification preferences and offline state
};

const rootReducer = combineReducers({
  auth: authReducer,
  notifications: notificationReducer,
  offline: offlineReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["persist/PERSIST", "persist/REHYDRATE"],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
