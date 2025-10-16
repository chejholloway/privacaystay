import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useNotifications } from "../hooks/useNotifications";
import { NotificationPreferences } from "../services/notificationService";

const NotificationPreferencesScreen: React.FC = () => {
  const {
    hasPermission,
    permissionStatus,
    preferences,
    requestPermissions,
    updatePreferences,
    openSettings,
    isLoading,
    error,
  } = useNotifications();

  const handlePermissionRequest = async () => {
    const granted = await requestPermissions();
    if (!granted) {
      Alert.alert(
        "Permission Required",
        "Notifications are disabled. You can enable them in your device settings.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: openSettings },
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

  const renderPreferenceItem = (
    key: keyof NotificationPreferences,
    title: string,
    description: string
  ) => (
    <View style={styles.preferenceItem}>
      <View style={styles.preferenceText}>
        <Text style={styles.preferenceTitle}>{title}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
      </View>
      <Switch
        value={preferences[key] as boolean}
        onValueChange={(value) => handlePreferenceChange(key, value)}
        disabled={!hasPermission || isLoading}
      />
    </View>
  );

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handlePermissionRequest}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notification Permissions</Text>
        <View style={styles.permissionStatus}>
          <Text style={styles.permissionText}>
            Status: {hasPermission ? "Enabled" : "Disabled"}
          </Text>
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
      </View>

      {hasPermission && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notification Types</Text>
            {renderPreferenceItem(
              "bookingUpdates",
              "Booking Updates",
              "Get notified about booking confirmations, changes, and reminders"
            )}
            {renderPreferenceItem(
              "messages",
              "Messages",
              "Receive notifications for new messages from hosts or guests"
            )}
            {renderPreferenceItem(
              "paymentConfirmations",
              "Payment Confirmations",
              "Get notified when payments are processed or refunded"
            )}
            {renderPreferenceItem(
              "marketingUpdates",
              "Marketing Updates",
              "Receive promotional offers and platform updates"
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
        </>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionDescription}>
          You can also manage notification settings in your device's Settings
          app.
        </Text>
        <TouchableOpacity style={styles.settingsButton} onPress={openSettings}>
          <Text style={styles.settingsButtonText}>Open Device Settings</Text>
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
  permissionStatus: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  permissionText: {
    fontSize: 16,
    color: "#333",
  },
  enableButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  enableButtonText: {
    color: "white",
    fontSize: 14,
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
  settingsButton: {
    backgroundColor: "#f0f0f0",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: "center",
  },
  settingsButtonText: {
    fontSize: 16,
    color: "#007AFF",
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

export default NotificationPreferencesScreen;
