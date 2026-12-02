import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { store } from "../store";
import { mockApiResponses } from "./mockData";

// Authentication test helpers
export const loginUser = async () => {
  const { auth } = require("@vacation-rental/api-client");
  auth.login.mockResolvedValueOnce(mockApiResponses.login);

  // Simulate login action
  store.dispatch({
    type: "auth/loginSuccess",
    payload: mockApiResponses.login,
  });
};

export const logoutUser = async () => {
  store.dispatch({
    type: "auth/logout",
  });
};

// Navigation test helpers
export const mockNavigationProp = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  setOptions: jest.fn(),
  isFocused: jest.fn(() => true),
  addListener: jest.fn(),
  removeListener: jest.fn(),
  canGoBack: jest.fn(() => true),
  getId: jest.fn(() => "test-screen"),
  getParent: jest.fn(),
  getState: jest.fn(() => ({
    key: "test-key",
    index: 0,
    routeNames: ["TestScreen"],
    routes: [{ key: "test-route", name: "TestScreen" }],
  })),
  reset: jest.fn(),
  setParams: jest.fn(),
  push: jest.fn(),
  pop: jest.fn(),
  popToTop: jest.fn(),
  replace: jest.fn(),
};

export const mockRouteProp = {
  key: "test-route",
  name: "TestScreen",
  params: {},
  path: undefined,
};

// Form testing helpers
export const fillForm = async (
  getByTestId: any,
  formData: Record<string, string>
) => {
  for (const [field, value] of Object.entries(formData)) {
    const input = getByTestId(`${field}-input`);
    await act(async () => {
      fireEvent.changeText(input, value);
    });
  }
};

export const submitForm = async (
  getByTestId: any,
  buttonTestId = "submit-button"
) => {
  const submitButton = getByTestId(buttonTestId);
  await act(async () => {
    fireEvent.press(submitButton);
  });
};

// Async state testing helpers
export const waitForLoadingToFinish = async (
  getByTestId: any,
  loadingTestId = "loading-indicator"
) => {
  await waitFor(
    () => {
      expect(() => getByTestId(loadingTestId)).toThrow();
    },
    { timeout: 5000 }
  );
};

export const waitForErrorToAppear = async (
  getByTestId: any,
  errorTestId = "error-message"
) => {
  await waitFor(
    () => {
      expect(getByTestId(errorTestId)).toBeTruthy();
    },
    { timeout: 5000 }
  );
};

// Network state helpers
export const mockNetworkConnected = () => {
  const NetInfo = require("@react-native-community/netinfo");
  NetInfo.fetch.mockResolvedValue({
    isConnected: true,
    isInternetReachable: true,
  });
  NetInfo.useNetInfo.mockReturnValue({
    isConnected: true,
    isInternetReachable: true,
  });
};

export const mockNetworkDisconnected = () => {
  const NetInfo = require("@react-native-community/netinfo");
  NetInfo.fetch.mockResolvedValue({
    isConnected: false,
    isInternetReachable: false,
  });
  NetInfo.useNetInfo.mockReturnValue({
    isConnected: false,
    isInternetReachable: false,
  });
};

// Permission helpers
export const mockPermissionGranted = (permission: string) => {
  switch (permission) {
    case "location":
      const Location = require("expo-location");
      Location.requestForegroundPermissionsAsync.mockResolvedValue({
        status: "granted",
      });
      break;
    case "camera":
      const ImagePicker = require("expo-image-picker");
      ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({
        status: "granted",
      });
      break;
    case "notifications":
      const Notifications = require("expo-notifications");
      Notifications.requestPermissionsAsync.mockResolvedValue({
        status: "granted",
      });
      break;
  }
};

export const mockPermissionDenied = (permission: string) => {
  switch (permission) {
    case "location":
      const Location = require("expo-location");
      Location.requestForegroundPermissionsAsync.mockResolvedValue({
        status: "denied",
      });
      break;
    case "camera":
      const ImagePicker = require("expo-image-picker");
      ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({
        status: "denied",
      });
      break;
    case "notifications":
      const Notifications = require("expo-notifications");
      Notifications.requestPermissionsAsync.mockResolvedValue({
        status: "denied",
      });
      break;
  }
};

// Biometric authentication helpers
export const mockBiometricSuccess = () => {
  const LocalAuthentication = require("expo-local-authentication");
  LocalAuthentication.authenticateAsync.mockResolvedValue({ success: true });
};

export const mockBiometricFailure = () => {
  const LocalAuthentication = require("expo-local-authentication");
  LocalAuthentication.authenticateAsync.mockResolvedValue({
    success: false,
    error: "Authentication failed",
  });
};

// Storage helpers
export const mockSecureStoreGet = (key: string, value: string | null) => {
  const SecureStore = require("expo-secure-store");
  SecureStore.getItemAsync.mockImplementation((k: string) =>
    k === key ? Promise.resolve(value) : Promise.resolve(null)
  );
};

export const mockSecureStoreSet = () => {
  const SecureStore = require("expo-secure-store");
  SecureStore.setItemAsync.mockResolvedValue(undefined);
};

// Performance testing helpers
export const measureRenderTime = async (renderFn: () => void) => {
  const startTime = performance.now();
  await act(async () => {
    renderFn();
  });
  const endTime = performance.now();
  return endTime - startTime;
};

// Gesture helpers
export const simulateSwipe = (
  element: any,
  direction: "left" | "right" | "up" | "down"
) => {
  const gestureState = {
    left: { dx: -100, dy: 0 },
    right: { dx: 100, dy: 0 },
    up: { dx: 0, dy: -100 },
    down: { dx: 0, dy: 100 },
  };

  fireEvent(element, "onPanGestureEvent", {
    nativeEvent: gestureState[direction],
  });
};

// Image loading helpers
export const mockImageLoad = (_uri: string, success = true) => {
  const FastImage = require("react-native-fast-image");
  if (success) {
    FastImage.preload.mockResolvedValue(undefined);
  } else {
    FastImage.preload.mockRejectedValue(new Error("Image load failed"));
  }
};

// Notification helpers
export const mockNotificationReceived = (notification: any) => {
  const Notifications = require("expo-notifications");
  const handler = Notifications.setNotificationHandler.mock.calls[0]?.[0];
  if (handler) {
    handler.handleNotification(notification);
  }
};

// Redux state helpers
export const getStoreState = () => store.getState();

export const dispatchAction = (action: any) => store.dispatch(action);

// Cleanup helpers
export const resetAllMocks = () => {
  jest.clearAllMocks();

  // Reset store to initial state
  store.dispatch({ type: "RESET_STORE" });
};

// Test data generators with validation
export const generateValidEmail = () => `test${Date.now()}@example.com`;
export const generateValidPassword = () => "TestPassword123!";
export const generateValidPhoneNumber = () => "+1234567890";

// Error simulation helpers
export const simulateApiError = (endpoint: string, error: any) => {
  const apiClient = require("@vacation-rental/api-client");
  const [service, method] = endpoint.split(".");
  if (apiClient.apiClient[service] && apiClient.apiClient[service][method]) {
    apiClient.apiClient[service][method].mockRejectedValueOnce(error);
  }
};

export const simulateNetworkError = () => {
  simulateApiError("auth.login", new Error("Network request failed"));
  simulateApiError("properties.search", new Error("Network request failed"));
  simulateApiError("bookings.getAll", new Error("Network request failed"));
};
