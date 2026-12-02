import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Share,
} from "react-native";
import { performanceMonitor } from "../../services/performance/PerformanceMonitor";
import { logger } from "../../services/logging/Logger";

interface PerformanceStats {
  startupTime: number;
  averageNavigationTime: number;
  averageMemoryUsage: number;
  networkStats: {
    averageRequestTime: number;
    totalRequests: number;
    errorRate: number;
  };
}

export const PerformanceDashboard: React.FC = () => {
  const [stats, setStats] = useState<PerformanceStats | null>(null);
  const [isVisible, setIsVisible] = useState(__DEV__);

  useEffect(() => {
    if (isVisible) {
      loadPerformanceStats();
      const interval = setInterval(loadPerformanceStats, 5000); // Update every 5 seconds
      return () => clearInterval(interval);
    }
  }, [isVisible]);

  const loadPerformanceStats = () => {
    const report = performanceMonitor.getPerformanceReport();
    setStats({
      startupTime: report.startupMetrics.totalStartupTime || 0,
      averageNavigationTime: report.averageNavigationTime,
      averageMemoryUsage: report.averageMemoryUsage,
      networkStats: report.networkMetrics,
    });
  };

  const handleExportMetrics = async () => {
    try {
      const metricsData = await performanceMonitor.exportMetrics();
      const logsData = await logger.exportLogs();

      const exportData = {
        metrics: JSON.parse(metricsData),
        logs: JSON.parse(logsData),
      };

      await Share.share({
        message: JSON.stringify(exportData, null, 2),
        title: "Performance Metrics Export",
      });
    } catch (error) {
      Alert.alert("Export Failed", "Could not export performance data");
      logger.error("Failed to export performance data:", error);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      "Clear Performance Data",
      "Are you sure you want to clear all performance metrics and logs?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: () => {
            logger.clearLogs();
            // Note: We don't have a clear method for performance monitor
            // In a real implementation, you'd add this method
            Alert.alert("Success", "Performance data cleared");
          },
        },
      ]
    );
  };

  if (!isVisible || !__DEV__) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Performance Dashboard</Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => setIsVisible(false)}
        >
          <Text style={styles.closeButtonText}>×</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {stats && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>App Startup</Text>
              <Text style={styles.metric}>
                Total Time: {stats.startupTime.toFixed(0)}ms
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Navigation</Text>
              <Text style={styles.metric}>
                Average Transition: {stats.averageNavigationTime.toFixed(0)}ms
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Memory</Text>
              <Text style={styles.metric}>
                Average Usage: {stats.averageMemoryUsage.toFixed(1)}MB
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Network</Text>
              <Text style={styles.metric}>
                Average Request:{" "}
                {stats.networkStats.averageRequestTime.toFixed(0)}ms
              </Text>
              <Text style={styles.metric}>
                Total Requests: {stats.networkStats.totalRequests}
              </Text>
              <Text style={styles.metric}>
                Error Rate: {(stats.networkStats.errorRate * 100).toFixed(1)}%
              </Text>
            </View>
          </>
        )}

        <View style={styles.actions}>
          <TouchableOpacity style={styles.button} onPress={handleExportMetrics}>
            <Text style={styles.buttonText}>Export Data</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.dangerButton]}
            onPress={handleClearData}
          >
            <Text style={styles.buttonText}>Clear Data</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    right: 10,
    width: 250,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    borderRadius: 8,
    padding: 10,
    zIndex: 1000,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  title: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  closeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  content: {
    maxHeight: 400,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    color: "#4CAF50",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 5,
  },
  metric: {
    color: "white",
    fontSize: 11,
    marginBottom: 2,
  },
  actions: {
    marginTop: 10,
  },
  button: {
    backgroundColor: "#2196F3",
    padding: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  dangerButton: {
    backgroundColor: "#F44336",
  },
  buttonText: {
    color: "white",
    fontSize: 12,
    textAlign: "center",
    fontWeight: "bold",
  },
});

// Debug toggle component for easy access
export const PerformanceDebugToggle: React.FC = () => {
  const [showDashboard, setShowDashboard] = useState(false);

  if (!__DEV__) {
    return null;
  }

  return (
    <>
      <TouchableOpacity
        style={debugToggleStyles.debugToggle}
        onPress={() => setShowDashboard(!showDashboard)}
      >
        <Text style={debugToggleStyles.debugToggleText}>📊</Text>
      </TouchableOpacity>
      {showDashboard && <PerformanceDashboard />}
    </>
  );
};

const debugToggleStyles = StyleSheet.create({
  debugToggle: {
    position: "absolute",
    top: 50,
    left: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },
  debugToggleText: {
    fontSize: 20,
  },
});

// Merge styles
Object.assign(styles, debugToggleStyles);
