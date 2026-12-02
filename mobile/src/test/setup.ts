import "react-native-gesture-handler/jestSetup";
import { mockApiResponses } from "./mockData";

// Mock react-native-reanimated
jest.mock("react-native-reanimated", () => {
  const Reanimated = require("react-native-reanimated/mock");
  Reanimated.default.call = () => {};
  return Reanimated;
});

// Mock @react-native-async-storage/async-storage
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

// Mock @react-native-community/netinfo
jest.mock("@react-native-community/netinfo", () => ({
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
  addEventListener: jest.fn(),
  useNetInfo: jest.fn(() => ({ isConnected: true })),
}));

// Mock expo modules
jest.mock("expo-constants", () => ({
  default: {
    expoConfig: {
      extra: {
        apiUrl: "http://localhost:3000",
      },
    },
  },
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: "granted" })),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: "granted" })
  ),
  getExpoPushTokenAsync: jest.fn(() =>
    Promise.resolve({ data: "mock-push-token" })
  ),
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelNotificationAsync: jest.fn(),
}));

jest.mock("expo-local-authentication", () => ({
  hasHardwareAsync: jest.fn(() => Promise.resolve(true)),
  isEnrolledAsync: jest.fn(() => Promise.resolve(true)),
  authenticateAsync: jest.fn(() => Promise.resolve({ success: true })),
  supportedAuthenticationTypesAsync: jest.fn(() => Promise.resolve([1, 2])),
}));

// Mock expo-location
jest.mock(
  "expo-location",
  () => ({
    requestForegroundPermissionsAsync: jest.fn(() =>
      Promise.resolve({ status: "granted" })
    ),
    requestBackgroundPermissionsAsync: jest.fn(() =>
      Promise.resolve({ status: "granted" })
    ),
    getCurrentPositionAsync: jest.fn(() =>
      Promise.resolve({
        coords: {
          latitude: 40.7128,
          longitude: -74.006,
          altitude: null,
          accuracy: 5,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      })
    ),
    watchPositionAsync: jest.fn(() =>
      Promise.resolve({
        remove: jest.fn(),
      })
    ),
    reverseGeocodeAsync: jest.fn(() =>
      Promise.resolve([
        {
          city: "New York",
          country: "United States",
          district: "Manhattan",
          isoCountryCode: "US",
          name: "123 Test St",
          postalCode: "10001",
          region: "NY",
          street: "Test Street",
          streetNumber: "123",
          subregion: "New York County",
          timezone: "America/New_York",
        },
      ])
    ),
    Accuracy: {
      High: 4,
      Balanced: 3,
    },
  }),
  { virtual: true }
);

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: "granted" })
  ),
  requestCameraPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: "granted" })
  ),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));

// Mock React Navigation
jest.mock("@react-navigation/native", () => {
  const actualNav = jest.requireActual("@react-navigation/native");
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      dispatch: jest.fn(),
      setOptions: jest.fn(),
      isFocused: jest.fn(() => true),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }),
    useRoute: () => ({
      params: {},
      key: "test-route",
      name: "TestScreen",
    }),
    useFocusEffect: jest.fn(),
  };
});

// Mock API Client
jest.mock("@vacation-rental/api-client", () => ({
  apiClient: {
    auth: {
      login: jest.fn(() => Promise.resolve(mockApiResponses.login)),
      logout: jest.fn(() => Promise.resolve()),
      refreshToken: jest.fn(() => Promise.resolve({ token: "new-token" })),
    },
    properties: {
      search: jest.fn(() => Promise.resolve(mockApiResponses.properties)),
      getById: jest.fn(() =>
        Promise.resolve(mockApiResponses.properties.data[0])
      ),
    },
    bookings: {
      getAll: jest.fn(() => Promise.resolve(mockApiResponses.bookings)),
      create: jest.fn(() => Promise.resolve(mockApiResponses.bookings.data[0])),
      update: jest.fn(() => Promise.resolve(mockApiResponses.bookings.data[0])),
    },
  },
}));

// Mock react-native-fast-image
jest.mock("react-native-fast-image", () => {
  const React = require("react");
  return {
    __esModule: true,
    default: React.forwardRef((props: any, ref: any) => {
      const { Image } = require("react-native");
      return React.createElement(Image, { ...props, ref });
    }),
    preload: jest.fn(),
    clearMemoryCache: jest.fn(),
    clearDiskCache: jest.fn(),
  };
});

// Silence the warning: Animated: `useNativeDriver` is not supported
jest.mock("react-native/Libraries/Animated/NativeAnimatedHelper");

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
};

// Mock performance monitoring
jest.mock("react-native-performance", () => ({
  Performance: {
    mark: jest.fn(),
    measure: jest.fn(),
    getEntriesByType: jest.fn(() => []),
    clearMarks: jest.fn(),
    clearMeasures: jest.fn(),
  },
}));

// Mock logging service
jest.mock("../utils/logger", () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock Redux Persist
jest.mock("redux-persist", () => {
  const real = jest.requireActual("redux-persist");
  return {
    ...real,
    persistReducer: jest
      .fn()
      .mockImplementation((_config, reducers) => reducers),
  };
});

// Mock device info
jest.mock("expo-device", () => ({
  isDevice: true,
  brand: "Apple",
  manufacturer: "Apple",
  modelName: "iPhone 14",
  osName: "iOS",
  osVersion: "16.0",
  platformApiLevel: null,
  deviceYearClass: 2022,
}));

// Global test timeout
jest.setTimeout(15000);
