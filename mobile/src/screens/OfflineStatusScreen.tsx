import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";
import {
  selectNetworkStatus,
  selectQueuedActions,
  selectSyncStatus,
  selectCacheStats,
  selectOfflineSettings,
} from "../store/slices/offlineSlice";
import { useOfflineActions } from "../hooks/useOfflineActions";
import { QueuedActionsList } from "../components/offline/QueuedActionsList";
import { SyncProgress } from "../components/offline/SyncProgress";

export const OfflineStatusScreen: React.FC = () => {
  const networkStatus = useSelector(selectNetworkStatus);
  const queuedActions = useSelector(selectQueuedActions);
  const syncStatus = useSelector(selectSyncStatus);
  const cacheStats = useSelector(selectCacheStats);
  const _offlineSettings = useSelector(selectOfflineSettings);

  const {
    triggerSync,
    clearAllActions,
    clearFailedActionsOnly,
    getFailedActions,
    getPendingActions,
  } = useOfflineActions();

  const [refreshing, setRefreshing] = React.useState(false);
  const [showSyncProgress, setShowSyncProgress] = React.useState(false);

  const failedActions = getFailedActions();
  const pendingActions = getPendingActions();

  const handleRefresh = async () => {
    setRefreshing(true);
    // Refresh network status and cache stats
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const handleSyncAll = async () => {
    if (!networkStatus.isConnected) {
      Alert.alert(
        "No Connection",
        "Please check your internet connection and try again."
      );
      return;
    }

    setShowSyncProgress(true);
    await triggerSync();
    setShowSyncProgress(false);
  };

  const handleClearAll = () => {
    Alert.alert(
      "Clear All Actions",
      "Are you sure you want to clear all pending actions? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: clearAllActions,
        },
      ]
    );
  };

  const handleClearFailed = () => {
    if (failedActions.length === 0) {
      Alert.alert("No Failed Actions", "There are no failed actions to clear.");
      return;
    }

    Alert.alert(
      "Clear Failed Actions",
      `Clear ${failedActions.length} failed actions?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear Failed",
          style: "destructive",
          onPress: clearFailedActionsOnly,
        },
      ]
    );
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getConnectionIcon = () => {
    if (!networkStatus.isConnected) return "cloud-offline";
    if (networkStatus.type === "wifi") return "wifi";
    if (networkStatus.type === "cellular") return "cellular";
    return "cloud-done";
  };

  const getConnectionColor = () => {
    if (!networkStatus.isConnected) return "#FF6B6B";
    if (networkStatus.isInternetReachable) return "#4CAF50";
    return "#FF9800";
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <SyncProgress
        visible={showSyncProgress}
        onClose={() => setShowSyncProgress(false)}
      />

      {/* Network Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Network Status</Text>
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <Ionicons
              name={getConnectionIcon()}
              size={24}
              color={getConnectionColor()}
            />
            <Text style={[styles.statusText, { color: getConnectionColor() }]}>
              {networkStatus.isConnected
                ? networkStatus.isInternetReachable
                  ? "Online"
                  : "Connected (No Internet)"
                : "Offline"}
            </Text>
          </View>

          <View style={styles.statusDetails}>
            <Text style={styles.statusDetail}>
              Connection: {networkStatus.type}
            </Text>
            {networkStatus.isWifiEnabled !== undefined && (
              <Text style={styles.statusDetail}>
                WiFi: {networkStatus.isWifiEnabled ? "Enabled" : "Disabled"}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Sync Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sync Status</Text>
        <View style={styles.statusCard}>
          <View style={styles.syncInfo}>
            <Text style={styles.syncLabel}>Last Sync:</Text>
            <Text style={styles.syncValue}>
              {syncStatus.lastSyncTime
                ? new Date(syncStatus.lastSyncTime).toLocaleString()
                : "Never"}
            </Text>
          </View>

          {syncStatus.isActive && (
            <View style={styles.syncInfo}>
              <Text style={styles.syncLabel}>Progress:</Text>
              <Text style={styles.syncValue}>
                {Math.round(syncStatus.progress)}%
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.syncButton,
              !networkStatus.isConnected && styles.syncButtonDisabled,
            ]}
            onPress={handleSyncAll}
            disabled={!networkStatus.isConnected || syncStatus.isActive}
          >
            <Ionicons
              name={syncStatus.isActive ? "hourglass" : "refresh"}
              size={16}
              color="white"
            />
            <Text style={styles.syncButtonText}>
              {syncStatus.isActive ? "Syncing..." : "Sync Now"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Queue Statistics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Queue Statistics</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{queuedActions.length}</Text>
            <Text style={styles.statLabel}>Total Actions</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#4CAF50" }]}>
              {pendingActions.length}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#FF6B6B" }]}>
              {failedActions.length}
            </Text>
            <Text style={styles.statLabel}>Failed</Text>
          </View>
        </View>
      </View>

      {/* Cache Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cache Information</Text>
        <View style={styles.statusCard}>
          <View style={styles.cacheInfo}>
            <Text style={styles.cacheLabel}>Cached Items:</Text>
            <Text style={styles.cacheValue}>{cacheStats.totalEntries}</Text>
          </View>

          <View style={styles.cacheInfo}>
            <Text style={styles.cacheLabel}>Cache Size:</Text>
            <Text style={styles.cacheValue}>
              {formatBytes(cacheStats.totalSize)}
            </Text>
          </View>

          {cacheStats.lastCleanup && (
            <View style={styles.cacheInfo}>
              <Text style={styles.cacheLabel}>Last Cleanup:</Text>
              <Text style={styles.cacheValue}>
                {new Date(cacheStats.lastCleanup).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Actions Management */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Queued Actions</Text>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.clearFailedButton]}
              onPress={handleClearFailed}
              disabled={failedActions.length === 0}
            >
              <Text style={styles.actionButtonText}>Clear Failed</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.clearAllButton]}
              onPress={handleClearAll}
              disabled={queuedActions.length === 0}
            >
              <Text style={styles.actionButtonText}>Clear All</Text>
            </TouchableOpacity>
          </View>
        </View>

        <QueuedActionsList showRetryButton={false} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: "white",
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  statusDetails: {
    marginLeft: 32,
  },
  statusDetail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  syncInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  syncLabel: {
    fontSize: 14,
    color: "#666",
  },
  syncValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  syncButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#007AFF",
    paddingVertical: 10,
    borderRadius: 6,
    marginTop: 8,
  },
  syncButtonDisabled: {
    backgroundColor: "#CCCCCC",
  },
  syncButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  statsGrid: {
    flexDirection: "row",
    paddingHorizontal: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "white",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  cacheInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cacheLabel: {
    fontSize: 14,
    color: "#666",
  },
  cacheValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  actionButtons: {
    flexDirection: "row",
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginLeft: 8,
  },
  clearFailedButton: {
    backgroundColor: "#FF9800",
  },
  clearAllButton: {
    backgroundColor: "#FF6B6B",
  },
  actionButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
});
