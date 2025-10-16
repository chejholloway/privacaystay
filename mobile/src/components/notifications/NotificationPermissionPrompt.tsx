import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { useNotifications } from "../../hooks/useNotifications";

interface NotificationPermissionPromptProps {
  visible: boolean;
  onClose: () => void;
  onPermissionGranted?: () => void;
  onPermissionDenied?: () => void;
}

const NotificationPermissionPrompt: React.FC<
  NotificationPermissionPromptProps
> = ({ visible, onClose, onPermissionGranted, onPermissionDenied }) => {
  const [isRequesting, setIsRequesting] = useState(false);
  const { requestPermissions, openSettings } = useNotifications();

  const handleRequestPermission = async () => {
    setIsRequesting(true);

    try {
      const granted = await requestPermissions();

      if (granted) {
        onPermissionGranted?.();
        onClose();
      } else {
        onPermissionDenied?.();
        // Show alert to guide user to settings
        Alert.alert(
          "Notifications Disabled",
          "To receive important updates about your bookings and messages, please enable notifications in your device settings.",
          [
            { text: "Not Now", style: "cancel", onPress: onClose },
            {
              text: "Open Settings",
              onPress: async () => {
                await openSettings();
                onClose();
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error("Error requesting notification permission:", error);
      Alert.alert(
        "Error",
        "Failed to request notification permission. Please try again.",
        [{ text: "OK", onPress: onClose }]
      );
    } finally {
      setIsRequesting(false);
    }
  };

  const handleSkip = () => {
    onPermissionDenied?.();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>🔔</Text>
          </View>

          <Text style={styles.title}>Stay Updated</Text>

          <Text style={styles.description}>
            Get notified about booking confirmations, messages from hosts, and
            important updates about your reservations.
          </Text>

          <View style={styles.benefits}>
            <View style={styles.benefitItem}>
              <Text style={styles.benefitIcon}>✓</Text>
              <Text style={styles.benefitText}>Booking confirmations</Text>
            </View>
            <View style={styles.benefitItem}>
              <Text style={styles.benefitIcon}>✓</Text>
              <Text style={styles.benefitText}>Host messages</Text>
            </View>
            <View style={styles.benefitItem}>
              <Text style={styles.benefitIcon}>✓</Text>
              <Text style={styles.benefitText}>Payment updates</Text>
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={handleRequestPermission}
              disabled={isRequesting}
            >
              <Text style={styles.primaryButtonText}>
                {isRequesting ? "Requesting..." : "Enable Notifications"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={handleSkip}
              disabled={isRequesting}
            >
              <Text style={styles.secondaryButtonText}>Not Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#f0f8ff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  icon: {
    fontSize: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  benefits: {
    alignSelf: "stretch",
    marginBottom: 24,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  benefitIcon: {
    fontSize: 16,
    color: "#4CAF50",
    marginRight: 12,
    width: 20,
  },
  benefitText: {
    fontSize: 15,
    color: "#333",
    flex: 1,
  },
  buttonContainer: {
    alignSelf: "stretch",
    gap: 12,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
  },
  primaryButton: {
    backgroundColor: "#007AFF",
  },
  primaryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  secondaryButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "500",
  },
});

export default NotificationPermissionPrompt;
