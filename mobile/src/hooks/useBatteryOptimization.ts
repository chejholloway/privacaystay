import { useState, useEffect, useCallback } from "react";
import {
  batteryOptimizer,
  OptimizationState,
} from "../services/optimization/BatteryOptimizer";
import { backgroundTaskManager } from "../services/optimization/backgroundTaskManager";
import { apiBatchingService } from "../services/optimization/apiBatchingService";
import { intelligentRefreshService } from "../services/optimization/intelligentRefreshService";
import { powerEfficientLocationService } from "../services/optimization/powerEfficientLocationService";
import type { LocationUpdate } from "../services/optimization/powerEfficientLocationService";

export interface BatteryOptimizationHookReturn {
  optimizationState: OptimizationState;
  shouldThrottleTask: (
    taskType: "network" | "location" | "background"
  ) => boolean;
  getThrottleInterval: (
    taskType: "network" | "location" | "background"
  ) => number;
  makeOptimizedApiRequest: <T>(endpoint: string, options?: any) => Promise<T>;
  registerBackgroundTask: (task: any) => void;
  registerRefreshStrategy: (strategy: any) => void;
  startLocationTracking: (options?: any) => Promise<boolean>;
  stopLocationTracking: () => Promise<void>;
  updateUserActivity: () => void;
  getOptimizationMetrics: () => any;
}

export const useBatteryOptimization = (): BatteryOptimizationHookReturn => {
  const [optimizationState, setOptimizationState] = useState<OptimizationState>(
    batteryOptimizer.getOptimizationState()
  );

  useEffect(() => {
    // Subscribe to optimization state changes
    const unsubscribe = batteryOptimizer.addListener(setOptimizationState);

    return unsubscribe;
  }, []);

  const shouldThrottleTask = useCallback(
    (taskType: "network" | "location" | "background") => {
      return batteryOptimizer.shouldThrottleTask(taskType);
    },
    []
  );

  const getThrottleInterval = useCallback(
    (taskType: "network" | "location" | "background") => {
      return batteryOptimizer.getThrottleInterval(taskType);
    },
    []
  );

  const makeOptimizedApiRequest = useCallback(
    async <T>(
      endpoint: string,
      options: {
        method?: "GET" | "POST" | "PUT" | "DELETE";
        data?: any;
        headers?: Record<string, string>;
        priority?: "high" | "medium" | "low";
        maxAge?: number;
        bypassBatching?: boolean;
      } = {}
    ): Promise<T> => {
      return apiBatchingService.makeRequest<T>(endpoint, options);
    },
    []
  );

  const registerBackgroundTask = useCallback(
    (task: {
      id: string;
      name: string;
      priority: "high" | "medium" | "low";
      interval: number;
      canRunInBackground: boolean;
      execute: () => Promise<void>;
    }) => {
      backgroundTaskManager.registerTask(task);
    },
    []
  );

  const registerRefreshStrategy = useCallback(
    (strategy: {
      id: string;
      name: string;
      baseInterval: number;
      priority: "critical" | "high" | "medium" | "low";
      conditions: any[];
      refreshFunction: () => Promise<void>;
    }) => {
      intelligentRefreshService.registerStrategy(strategy);
    },
    []
  );

  const startLocationTracking = useCallback(
    async (
      options: {
        accuracy?: any;
        distanceInterval?: number;
        timeInterval?: number;
        enableBackgroundTracking?: boolean;
      } = {}
    ): Promise<boolean> => {
      return powerEfficientLocationService.startTracking(options);
    },
    []
  );

  const stopLocationTracking = useCallback(async (): Promise<void> => {
    return powerEfficientLocationService.stopTracking();
  }, []);

  const updateUserActivity = useCallback(() => {
    intelligentRefreshService.updateUserActivity();
  }, []);

  const getOptimizationMetrics = useCallback(() => {
    return {
      batteryState: batteryOptimizer.getOptimizationState(),
      backgroundTasks: backgroundTaskManager.getAllTasks(),
      refreshStrategies: intelligentRefreshService.getAllStrategies(),
      apiCacheStats: apiBatchingService.getCacheStats(),
      locationHistory: powerEfficientLocationService.getLocationHistory(
        Date.now() - 60 * 60 * 1000
      ), // Last hour
    };
  }, []);

  return {
    optimizationState,
    shouldThrottleTask,
    getThrottleInterval,
    makeOptimizedApiRequest,
    registerBackgroundTask,
    registerRefreshStrategy,
    startLocationTracking,
    stopLocationTracking,
    updateUserActivity,
    getOptimizationMetrics,
  };
};

// Hook for component-level battery optimization
export const useComponentBatteryOptimization = (_componentName: string) => {
  const { optimizationState, shouldThrottleTask, getThrottleInterval } =
    useBatteryOptimization();

  const shouldRenderExpensiveContent = useCallback(() => {
    // Don't render expensive content in aggressive optimization mode
    return optimizationState.optimizationLevel !== "aggressive";
  }, [optimizationState.optimizationLevel]);

  const shouldEnableAnimations = useCallback(() => {
    // Disable animations in conservative or aggressive mode
    return optimizationState.optimizationLevel === "normal";
  }, [optimizationState.optimizationLevel]);

  const shouldPreloadImages = useCallback(() => {
    // Only preload images in normal mode and when not on cellular
    return (
      optimizationState.optimizationLevel === "normal" &&
      optimizationState.networkType !== "cellular"
    );
  }, [optimizationState.optimizationLevel, optimizationState.networkType]);

  const getUpdateInterval = useCallback(
    (baseInterval: number) => {
      const multiplier =
        optimizationState.optimizationLevel === "aggressive"
          ? 4
          : optimizationState.optimizationLevel === "conservative"
            ? 2
            : 1;
      return baseInterval * multiplier;
    },
    [optimizationState.optimizationLevel]
  );

  return {
    optimizationState,
    shouldRenderExpensiveContent,
    shouldEnableAnimations,
    shouldPreloadImages,
    getUpdateInterval,
    shouldThrottleTask,
    getThrottleInterval,
  };
};

// Hook for API optimization
export const useOptimizedApi = () => {
  const { makeOptimizedApiRequest, optimizationState } =
    useBatteryOptimization();

  const get = useCallback(
    <T>(
      endpoint: string,
      options: {
        priority?: "high" | "medium" | "low";
        maxAge?: number;
        bypassBatching?: boolean;
      } = {}
    ) => {
      return makeOptimizedApiRequest<T>(endpoint, {
        method: "GET",
        ...options,
      });
    },
    [makeOptimizedApiRequest]
  );

  const post = useCallback(
    <T>(
      endpoint: string,
      data: any,
      options: {
        priority?: "high" | "medium" | "low";
        headers?: Record<string, string>;
        bypassBatching?: boolean;
      } = {}
    ) => {
      return makeOptimizedApiRequest<T>(endpoint, {
        method: "POST",
        data,
        ...options,
      });
    },
    [makeOptimizedApiRequest]
  );

  const put = useCallback(
    <T>(
      endpoint: string,
      data: any,
      options: {
        priority?: "high" | "medium" | "low";
        headers?: Record<string, string>;
        bypassBatching?: boolean;
      } = {}
    ) => {
      return makeOptimizedApiRequest<T>(endpoint, {
        method: "PUT",
        data,
        ...options,
      });
    },
    [makeOptimizedApiRequest]
  );

  const del = useCallback(
    <T>(
      endpoint: string,
      options: {
        priority?: "high" | "medium" | "low";
        headers?: Record<string, string>;
        bypassBatching?: boolean;
      } = {}
    ) => {
      return makeOptimizedApiRequest<T>(endpoint, {
        method: "DELETE",
        ...options,
      });
    },
    [makeOptimizedApiRequest]
  );

  const shouldBatchRequests = useCallback(() => {
    // Enable batching in conservative or aggressive modes
    return optimizationState.optimizationLevel !== "normal";
  }, [optimizationState.optimizationLevel]);

  return {
    get,
    post,
    put,
    delete: del,
    shouldBatchRequests,
    optimizationState,
  };
};

// Hook for location optimization
export const useOptimizedLocation = () => {
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<LocationUpdate | null>(
    null
  );

  const { optimizationState } = useBatteryOptimization();

  const startTracking = useCallback(async (options = {}) => {
    const success = await powerEfficientLocationService.startTracking(options);
    setIsTracking(success);
    return success;
  }, []);

  const stopTracking = useCallback(async () => {
    await powerEfficientLocationService.stopTracking();
    setIsTracking(false);
  }, []);

  const getCurrentLocation = useCallback((maxAge?: number) => {
    return powerEfficientLocationService.getCurrentLocation(maxAge);
  }, []);

  const getLocationWithFallback = useCallback((options = {}) => {
    return powerEfficientLocationService.getLocationWithFallback(options);
  }, []);

  useEffect(() => {
    // Subscribe to location updates
    const unsubscribe = powerEfficientLocationService.addTrackingListener(
      (update) => {
        setCurrentLocation(update);
      }
    );

    return unsubscribe;
  }, []);

  const shouldUseHighAccuracy = useCallback(() => {
    // Only use high accuracy in normal optimization mode
    return optimizationState.optimizationLevel === "normal";
  }, [optimizationState.optimizationLevel]);

  const getOptimalUpdateInterval = useCallback(() => {
    const baseInterval = 30000; // 30 seconds
    const multiplier =
      optimizationState.optimizationLevel === "aggressive"
        ? 8
        : optimizationState.optimizationLevel === "conservative"
          ? 4
          : 1;
    return baseInterval * multiplier;
  }, [optimizationState.optimizationLevel]);

  return {
    isTracking,
    currentLocation,
    startTracking,
    stopTracking,
    getCurrentLocation,
    getLocationWithFallback,
    shouldUseHighAccuracy,
    getOptimalUpdateInterval,
    optimizationState,
  };
};
