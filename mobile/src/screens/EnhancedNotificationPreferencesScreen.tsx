import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  Alert,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useIntegratedNotifications } from "../hooks/useIntegratedNotifications";
import { NotificationPreferences } from "@vacation-rental/shared-types";

const EnhancedNotificationPreferencesScreen: React.FC = () => {
  const {
    hasPermission,
    preferences,
    subscription,
    isBackendConnected,
    requestPermissions,
    updatePreferences,
    syncWithBackend,
    sendTestNotification,
    isLoading,
    error,
  } = useIntegratedNotifications();

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncWithBackend();
    setRefreshing(false);
  };

  const handlePermissionRequest = async () => {
    const granted = await requestPermissions();
    if (!granted) {
      Alert.alert(
        "Permission Required",
        "Notifications are disabled. You can enable them in your device settings.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Open Settings",
            onPress: () => console.log("Open settings"),
          },
        ]
      );
    }
  };

  const handlePreferenceChange = async (
    key: keyof NotificationPreferences,
    value: boolean
  ) => {
    await updatePreferences({ [key]: value });
  };

  const handleTestNotification = async () => {
    try {
      await sendTestNotification();
      Alert.alert("Success", "Test notification sent!");
    } catch (_error) {
      Alert.alert("Error", "Failed to send test notification");
    }
  };

  const renderConnectionStatus = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Connection Status</Text>
      <View style={styles.statusContainer}>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>Local Permissions:</Text>
          <View
            style={[
              styles.statusIndicator,
              hasPermission ? styles.statusActive : styles.statusInactive,
            ]}
          >
            <Text style={styles.statusText}>
              {hasPermission ? "Enabled" : "Disabled"}
            </Text>
          </View>
        </View>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>Backend Connection:</Text>
          <View
            style={[
              styles.statusIndicator,
              isBackendConnected ? styles.statusActive : styles.statusInactive,
            ]}
          >
            <Text style={styles.statusText}>
              {isBackendConnected ? "Connected" : "Disconnected"}
            </Text>
          </View>
        </View>
        {subscription && (
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Device ID:</Text>
            <Text style={styles.deviceId}>{subscription.deviceId}</Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderPreferenceItem = (
    key: keyof NotificationPreferences,
    title: string,
    description: string,
    requiresBackend: boolean = false
  ) => (
    <View style={styles.preferenceItem}>
      <View style={styles.preferenceText}>
        <Text style={styles.preferenceTitle}>{title}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
        {requiresBackend && !isBackendConnected && (
          <Text style={styles.warningText}>Requires backend connection</Text>
        )}
      </View>
      <Switch
        value={preferences[key] as boolean}
        onValueChange={(value) => handlePreferenceChange(key, value)}
        disabled={
          !hasPermission ||
          isLoading ||
          (requiresBackend && !isBackendConnected)
        }
      />
    </View>
  );

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {renderConnectionStatus()}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notification Permissions</Text>
        {!hasPermission && (
          <TouchableOpacity
            style={styles.enableButton}
            onPress={handlePermissionRequest}
            disabled={isLoading}
          >
            <Text style={styles.enableButtonText}>
              {isLoading ? "Requesting..." : "Enable Notifications"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {hasPermission && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notification Types</Text>
            {renderPreferenceItem(
              "bookingUpdates",
              "Booking Updates",
              "Get notified about booking confirmations, changes, and reminders",
              true
            )}
            {renderPreferenceItem(
              "messages",
              "Messages",
              "Receive notifications for new messages from hosts or guests",
              true
            )}
            {renderPreferenceItem(
              "paymentConfirmations",
              "Payment Confirmations",
              "Get notified when payments are processed or refunded",
              true
            )}
            {renderPreferenceItem(
              "marketingUpdates",
              "Marketing Updates",
              "Receive promotional offers and platform updates",
              true
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notification Settings</Text>
            {renderPreferenceItem(
              "soundEnabled",
              "Sound",
              "Play sound when receiving notifications"
            )}
            {renderPreferenceItem(
              "vibrationEnabled",
              "Vibration",
              "Vibrate device when receiving notifications"
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Testing</Text>
            <TouchableOpacity
              style={styles.testButton}
              onPress={handleTestNotification}
              disabled={isLoading}
            >
              <Text style={styles.testButtonText}>
                {isLoading ? "Sending..." : "Send Test Notification"}
              </Text>
            </TouchableOpacity>
            <Text style={styles.testDescription}>
              {isBackendConnected
                ? "This will send a test notification through the backend service"
                : "This will send a local test notification"}
            </Text>
          </View>
        </>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionDescription}>
          Notification preferences are synced across all your devices when
          connected to the backend.
        </Text>
        <TouchableOpacity
          style={styles.syncButton}
          onPress={syncWithBackend}
          disabled={isLoading}
        >
          <Text style={styles.syncButtonText}>
            {isLoading ? "Syncing..." : "Sync with Backend"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  section: {
    backgroundColor: "white",
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 8,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    color: "#333",
  },
  sectionDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 16,
    lineHeight: 20,
  },
  statusContainer: {
    gap: 12,
  },
  statusItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusLabel: {
    fontSize: 16,
    color: "#333",
    flex: 1,
  },
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 80,
    alignItems: "center",
  },
  statusActive: {
    backgroundColor: "#E8F5E8",
  },
  statusInactive: {
    backgroundColor: "#FFE8E8",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#333",
  },
  deviceId: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },
  enableButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: "center",
  },
  enableButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  preferenceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  preferenceText: {
    flex: 1,
    marginRight: 16,
  },
  preferenceTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
    marginBottom: 4,
  },
  preferenceDescription: {
    fontSize: 14,
    color: "#666",
    lineHeight: 18,
  },
  warningText: {
    fontSize: 12,
    color: "#FF9500",
    marginTop: 4,
    fontStyle: "italic",
  },
  testButton: {
    backgroundColor: "#34C759",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: "center",
    marginBottom: 8,
  },
  testButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  testDescription: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    lineHeight: 16,
  },
  syncButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: "center",
  },
  syncButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#FF3B30",
    textAlign: "center",
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
});

export default EnhancedNotificationPreferencesScreen;
