import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import {
  useBatteryOptimization,
  useComponentBatteryOptimization,
  useOptimizedApi,
  useOptimizedLocation,
} from "../../hooks/useBatteryOptimization";

export const BatteryOptimizationDemo: React.FC = () => {
  const {
    optimizationState,
    registerBackgroundTask,
    registerRefreshStrategy,
    updateUserActivity,
    getOptimizationMetrics,
  } = useBatteryOptimization();

  const {
    shouldRenderExpensiveContent,
    shouldEnableAnimations,
    shouldPreloadImages,
    getUpdateInterval,
  } = useComponentBatteryOptimization("BatteryOptimizationDemo");

  const { get: apiGet, shouldBatchRequests } = useOptimizedApi();

  const {
    isTracking,
    currentLocation,
    startTracking,
    stopTracking,
    shouldUseHighAccuracy,
    getOptimalUpdateInterval,
  } = useOptimizedLocation();

  const [metrics, setMetrics] = useState<any>(null);
  const [demoTaskActive, setDemoTaskActive] = useState(false);

  useEffect(() => {
    // Register a demo background task
    registerBackgroundTask({
      id: "demo_sync_task",
      name: "Demo Data Sync",
      priority: "medium",
      interval: 60000, // 1 minute
      canRunInBackground: true,
      execute: async () => {
        console.log("Demo background task executed");
        // Simulate some work
        await new Promise((resolve) => setTimeout(resolve, 1000));
      },
    });

    // Register a demo refresh strategy
    registerRefreshStrategy({
      id: "demo_refresh_strategy",
      name: "Demo Data Refresh",
      baseInterval: 30000, // 30 seconds
      priority: "medium",
      conditions: [
        {
          type: "app_state",
          condition: "background",
          multiplier: 3, // 3x slower in background
        },
        {
          type: "battery",
          condition: "low",
          multiplier: 2, // 2x slower on low battery
        },
      ],
      refreshFunction: async () => {
        console.log("Demo refresh strategy executed");
        // Simulate data refresh
        await new Promise((resolve) => setTimeout(resolve, 500));
      },
    });

    return () => {
      // Cleanup would happen automatically, but we could unregister here
    };
  }, [registerBackgroundTask, registerRefreshStrategy]);

  const handleUserInteraction = () => {
    updateUserActivity();
    Alert.alert(
      "User Activity",
      "User activity updated - this will affect refresh strategies"
    );
  };

  const handleGetMetrics = async () => {
    const currentMetrics = getOptimizationMetrics();
    setMetrics(currentMetrics);
  };

  const handleApiTest = async () => {
    try {
      // This would make an optimized API request
      const _result = await apiGet(
        "https://jsonplaceholder.typicode.com/posts/1",
        {
          priority: "medium",
          maxAge: 60000, // Cache for 1 minute
        }
      );
      Alert.alert(
        "API Test",
        `Request successful! Batching: ${shouldBatchRequests()}`
      );
    } catch (error) {
      Alert.alert(
        "API Test",
        `Request failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  };

  const handleLocationToggle = async () => {
    if (isTracking) {
      await stopTracking();
    } else {
      const success = await startTracking({
        timeInterval: getOptimalUpdateInterval(),
        enableBackgroundTracking: true,
      });
      if (!success) {
        Alert.alert("Location Error", "Failed to start location tracking");
      }
    }
  };

  const getOptimizationLevelColor = () => {
    switch (optimizationState.optimizationLevel) {
      case "aggressive":
        return "#ff4444";
      case "conservative":
        return "#ffaa00";
      default:
        return "#44ff44";
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Battery Optimization Demo</Text>

      {/* Optimization State */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Optimization State</Text>
        <View style={styles.stateContainer}>
          <View
            style={[
              styles.statusIndicator,
              { backgroundColor: getOptimizationLevelColor() },
            ]}
          />
          <Text style={styles.stateText}>
            Level: {optimizationState.optimizationLevel.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.infoText}>
          Low Battery: {optimizationState.isLowBattery ? "Yes" : "No"}
        </Text>
        <Text style={styles.infoText}>
          Background Mode: {optimizationState.isBackgroundMode ? "Yes" : "No"}
        </Text>
        <Text style={styles.infoText}>
          Network: {optimizationState.networkType}
        </Text>
      </View>

      {/* Component Optimizations */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Component Optimizations</Text>
        <Text style={styles.infoText}>
          Expensive Content:{" "}
          {shouldRenderExpensiveContent() ? "Enabled" : "Disabled"}
        </Text>
        <Text style={styles.infoText}>
          Animations: {shouldEnableAnimations() ? "Enabled" : "Disabled"}
        </Text>
        <Text style={styles.infoText}>
          Image Preloading: {shouldPreloadImages() ? "Enabled" : "Disabled"}
        </Text>
        <Text style={styles.infoText}>
          Update Interval: {getUpdateInterval(1000)}ms
        </Text>

        {shouldRenderExpensiveContent() && (
          <View style={styles.expensiveContent}>
            <Text style={styles.expensiveText}>
              🎨 Expensive Content Rendered
            </Text>
          </View>
        )}
      </View>

      {/* API Optimization */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>API Optimization</Text>
        <Text style={styles.infoText}>
          Request Batching: {shouldBatchRequests() ? "Enabled" : "Disabled"}
        </Text>
        <TouchableOpacity style={styles.button} onPress={handleApiTest}>
          <Text style={styles.buttonText}>Test Optimized API Request</Text>
        </TouchableOpacity>
      </View>

      {/* Location Optimization */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location Optimization</Text>
        <View style={styles.switchContainer}>
          <Text style={styles.infoText}>Location Tracking</Text>
          <Switch value={isTracking} onValueChange={handleLocationToggle} />
        </View>
        <Text style={styles.infoText}>
          High Accuracy: {shouldUseHighAccuracy() ? "Enabled" : "Disabled"}
        </Text>
        <Text style={styles.infoText}>
          Update Interval: {getOptimalUpdateInterval()}ms
        </Text>
        {currentLocation && (
          <Text style={styles.infoText}>
            Current Location: {currentLocation.location.latitude.toFixed(4)},{" "}
            {currentLocation.location.longitude.toFixed(4)}
          </Text>
        )}
      </View>

      {/* Background Tasks */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Background Tasks</Text>
        <View style={styles.switchContainer}>
          <Text style={styles.infoText}>Demo Task Active</Text>
          <Switch value={demoTaskActive} onValueChange={setDemoTaskActive} />
        </View>
      </View>

      {/* User Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>User Activity</Text>
        <TouchableOpacity style={styles.button} onPress={handleUserInteraction}>
          <Text style={styles.buttonText}>Update User Activity</Text>
        </TouchableOpacity>
      </View>

      {/* Metrics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Optimization Metrics</Text>
        <TouchableOpacity style={styles.button} onPress={handleGetMetrics}>
          <Text style={styles.buttonText}>Get Current Metrics</Text>
        </TouchableOpacity>

        {metrics && (
          <View style={styles.metricsContainer}>
            <Text style={styles.metricsText}>
              Background Tasks: {metrics.backgroundTasks.length}
            </Text>
            <Text style={styles.metricsText}>
              Refresh Strategies: {metrics.refreshStrategies.length}
            </Text>
            <Text style={styles.metricsText}>
              API Cache Size: {metrics.apiCacheStats.size}
            </Text>
            <Text style={styles.metricsText}>
              Location History: {metrics.locationHistory.length} entries
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#333",
  },
  section: {
    backgroundColor: "white",
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  stateContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  stateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  expensiveContent: {
    backgroundColor: "#e8f4fd",
    padding: 12,
    borderRadius: 6,
    marginTop: 8,
  },
  expensiveText: {
    fontSize: 16,
    textAlign: "center",
    color: "#0066cc",
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 6,
    marginTop: 8,
  },
  buttonText: {
    color: "white",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
  },
  metricsContainer: {
    backgroundColor: "#f8f9fa",
    padding: 12,
    borderRadius: 6,
    marginTop: 8,
  },
  metricsText: {
    fontSize: 14,
    color: "#495057",
    marginBottom: 4,
  },
});
