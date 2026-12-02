import { useEffect, useCallback, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import { performanceMonitor } from "../services/performance/PerformanceMonitor";

export interface UsePerformanceMonitorOptions {
  trackNavigation?: boolean;
  trackScreenRender?: boolean;
  screenName?: string;
}

export const usePerformanceMonitor = (
  options: UsePerformanceMonitorOptions = {}
) => {
  const {
    trackNavigation = true,
    trackScreenRender = true,
    screenName,
  } = options;

  const navigation = useNavigation();
  const screenRenderStartTime = useRef<number>(Date.now());
  const navigationStartTime = useRef<number>(0);

  // Track screen render time
  useEffect(() => {
    if (trackScreenRender && screenName) {
      const renderTime = Date.now() - screenRenderStartTime.current;
      performanceMonitor.recordMetric("screen_render_time", renderTime, {
        screenName,
      });
    }
  }, [trackScreenRender, screenName]);

  // Track navigation performance
  useEffect(() => {
    if (!trackNavigation) return;

    const unsubscribeFocus = navigation.addListener("focus", (e) => {
      const targetScreenName =
        screenName || e.target?.split("-")[0] || "unknown";
      if (navigationStartTime.current > 0) {
        performanceMonitor.recordNavigationComplete(targetScreenName);
      }
    });

    const unsubscribeBlur = navigation.addListener("beforeRemove", (e) => {
      const targetScreenName =
        screenName || e.target?.split("-")[0] || "unknown";
      performanceMonitor.recordNavigationStart(targetScreenName);
      navigationStartTime.current = Date.now();
    });

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [navigation, trackNavigation, screenName]);

  // Performance timing utilities
  const startTiming = useCallback((name: string) => {
    return performanceMonitor.startTiming(name);
  }, []);

  const timeAsync = useCallback(
    async <T>(name: string, operation: () => Promise<T>): Promise<T> => {
      return performanceMonitor.timeAsync(name, operation);
    },
    []
  );

  const recordMetric = useCallback(
    (name: string, value: number, metadata?: Record<string, any>) => {
      performanceMonitor.recordMetric(name, value, metadata);
    },
    []
  );

  return {
    startTiming,
    timeAsync,
    recordMetric,
  };
};

// Hook for component-level performance tracking
export const useComponentPerformance = (componentName: string) => {
  const renderStartTime = useRef<number>(Date.now());
  const mountTime = useRef<number>(0);

  useEffect(() => {
    // Record mount time
    mountTime.current = Date.now();
    const mountDuration = mountTime.current - renderStartTime.current;
    performanceMonitor.recordMetric("component_mount_time", mountDuration, {
      componentName,
    });

    // Record unmount time when component unmounts
    return () => {
      const unmountTime = Date.now();
      const lifetimeDuration = unmountTime - mountTime.current;
      performanceMonitor.recordMetric("component_lifetime", lifetimeDuration, {
        componentName,
      });
    };
  }, [componentName]);

  const recordRenderTime = useCallback(() => {
    const renderTime = Date.now() - renderStartTime.current;
    performanceMonitor.recordMetric("component_render_time", renderTime, {
      componentName,
    });
    renderStartTime.current = Date.now();
  }, [componentName]);

  return {
    recordRenderTime,
  };
};

// Hook for API call performance tracking
export const useApiPerformance = () => {
  const trackApiCall = useCallback(
    async <T>(
      apiCall: () => Promise<T>,
      endpoint: string,
      method: string = "GET"
    ): Promise<T> => {
      const startTime = Date.now();

      try {
        const result = await apiCall();
        const duration = Date.now() - startTime;

        performanceMonitor.recordNetworkRequest({
          url: endpoint,
          method,
          duration,
          status: 200, // Assume success if no error thrown
          size: JSON.stringify(result).length,
          timestamp: Date.now(),
        });

        return result;
      } catch (error) {
        const duration = Date.now() - startTime;

        performanceMonitor.recordNetworkRequest({
          url: endpoint,
          method,
          duration,
          status: (error as { status?: number }).status || 500,
          size: 0,
          timestamp: Date.now(),
        });

        throw error;
      }
    },
    []
  );

  return {
    trackApiCall,
  };
};
