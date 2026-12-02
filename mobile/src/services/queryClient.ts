import { QueryClient } from "@tanstack/react-query";
import { persistQueryClient } from "@tanstack/react-query-persist-client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CacheManager } from "./cacheManager";
import { log } from "../utils/logger";

// Custom persister for AsyncStorage
const asyncStoragePersister = {
  persistClient: async (client: unknown) => {
    try {
      await AsyncStorage.setItem(
        "REACT_QUERY_OFFLINE_CACHE",
        JSON.stringify(client)
      );
    } catch (error) {
      log.error("Failed to persist query client:", error);
    }
  },
  restoreClient: async () => {
    try {
      const cachedClient = await AsyncStorage.getItem(
        "REACT_QUERY_OFFLINE_CACHE"
      );
      return cachedClient ? JSON.parse(cachedClient) : undefined;
    } catch (error) {
      log.error("Failed to restore query client:", error);
      return undefined;
    }
  },
  removeClient: async () => {
    try {
      await AsyncStorage.removeItem("REACT_QUERY_OFFLINE_CACHE");
    } catch (error) {
      log.error("Failed to remove query client:", error);
    }
  },
};

// Create query client with offline-first configuration
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cache data for 24 hours
      staleTime: 24 * 60 * 60 * 1000,
      // Keep data in cache for 7 days
      gcTime: 7 * 24 * 60 * 60 * 1000,
      // Retry failed requests 3 times
      retry: 3,
      // Retry with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Don't refetch on window focus in mobile
      refetchOnWindowFocus: false,
      // Don't refetch on reconnect by default (we'll handle this manually)
      refetchOnReconnect: false,
      // Use network-first strategy but fallback to cache
      networkMode: "offlineFirst",
    },
    mutations: {
      // Retry mutations 2 times
      retry: 2,
      // Use offline-first for mutations too
      networkMode: "offlineFirst",
    },
  },
});

// Initialize persistence
export const initializeQueryPersistence = async () => {
  try {
    // ponytail: dual @tanstack/query-core type instances (5.90.3 vs 5.90.5)
    // make the generics nominally incompatible; runtime is identical.
    await persistQueryClient({
      queryClient,
      persister: asyncStoragePersister,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      hydrateOptions: {
        // Don't refetch immediately on hydration
        defaultOptions: {
          queries: {},
        },
      },
    } as never);
  } catch (error) {
    log.error("Failed to initialize query persistence:", error);
  }
};

// Query key factories for consistent caching
export const queryKeys = {
  // Properties
  properties: ["properties"] as const,
  property: (id: string) => [...queryKeys.properties, id] as const,
  propertySearch: (params: Record<string, any>) =>
    [...queryKeys.properties, "search", params] as const,

  // Bookings
  bookings: ["bookings"] as const,
  booking: (id: string) => [...queryKeys.bookings, id] as const,
  userBookings: (userId: string) =>
    [...queryKeys.bookings, "user", userId] as const,

  // User
  user: ["user"] as const,
  userProfile: (id: string) => [...queryKeys.user, "profile", id] as const,

  // Messages
  messages: ["messages"] as const,
  conversation: (id: string) =>
    [...queryKeys.messages, "conversation", id] as const,

  // Notifications
  notifications: ["notifications"] as const,
  userNotifications: (userId: string) =>
    [...queryKeys.notifications, "user", userId] as const,
};

// Cache invalidation helpers
export const invalidateQueries = {
  properties: () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.properties }),
  property: (id: string) =>
    queryClient.invalidateQueries({ queryKey: queryKeys.property(id) }),
  bookings: () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.bookings }),
  booking: (id: string) =>
    queryClient.invalidateQueries({ queryKey: queryKeys.booking(id) }),
  userBookings: (userId: string) =>
    queryClient.invalidateQueries({ queryKey: queryKeys.userBookings(userId) }),
  user: () => queryClient.invalidateQueries({ queryKey: queryKeys.user }),
  messages: () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.messages }),
  notifications: () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
};

// Prefetch helpers for better offline experience
export const prefetchQueries = {
  property: async (id: string, propertyData?: unknown) => {
    if (propertyData) {
      queryClient.setQueryData(queryKeys.property(id), propertyData);
    } else {
      // This would typically fetch from API
      log.debug(`Prefetching property ${id}`);
    }
  },

  userBookings: async (userId: string, bookingsData?: unknown) => {
    if (bookingsData) {
      queryClient.setQueryData(queryKeys.userBookings(userId), bookingsData);
    } else {
      log.debug(`Prefetching bookings for user ${userId}`);
    }
  },
};

// Cache warming - preload critical data
export const warmCache = async (userId?: string) => {
  try {
    const cacheManager = CacheManager.getInstance();

    // Validate cache integrity first
    const validation = await cacheManager.validateIntegrity();
    if (!validation.isValid) {
      log.info(
        "Cache integrity issues found and repaired:",
        validation.repairedKeys.length
      );
    }

    // Prefetch user-specific data if user is logged in
    if (userId) {
      // These would typically trigger actual API calls
      log.debug(`Warming cache for user ${userId}`);
      // await prefetchQueries.userBookings(userId);
    }

    log.debug("Cache warming completed");
  } catch (error) {
    log.error("Cache warming failed:", error);
  }
};

// Network status integration
export const handleNetworkChange = (isConnected: boolean) => {
  if (isConnected) {
    // When network comes back, refetch stale queries
    queryClient.refetchQueries({
      type: "active",
      stale: true,
    });
  }
};

// Cleanup old cache data
export const cleanupCache = async () => {
  try {
    const cacheManager = CacheManager.getInstance();
    const stats = await cacheManager.getStats();

    log.debug("Cache stats before cleanup:", stats);

    // Remove expired queries
    queryClient.clear();

    // Validate and repair cache
    await cacheManager.validateIntegrity();

    log.debug("Cache cleanup completed");
  } catch (error) {
    log.error("Cache cleanup failed:", error);
  }
};
