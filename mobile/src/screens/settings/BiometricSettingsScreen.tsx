import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Alert,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "../../components/common/Button";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import { AuthService } from "../../services/auth/AuthService";

export const BiometricSettingsScreen: React.FC = () => {
  const { biometricEnabled, disableBiometricAuth, error, clearError } =
    useAuth();
  const [isAvailable, setIsAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<string>(
    "Biometric Authentication"
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  useEffect(() => {
    if (error) {
      Alert.alert("Error", error, [{ text: "OK", onPress: clearError }]);
    }
  }, [error, clearError]);

  const checkBiometricAvailability = async () => {
    try {
      const authService = AuthService.getInstance();
      const available = await authService.isBiometricAvailable();
      setIsAvailable(available);

      if (available) {
        const type = await authService.getBiometricTypeDescription();
        setBiometricType(type);
      }
    } catch (error) {
      console.error("Error checking biometric availability:", error);
      setIsAvailable(false);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleToggleBiometric = async (enabled: boolean) => {
    if (!enabled) {
      // Disabling biometric auth
      Alert.alert(
        "Disable Biometric Authentication",
        `Are you sure you want to disable ${biometricType}? You'll need to use your password to sign in.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Disable",
            style: "destructive",
            onPress: async () => {
              setIsLoading(true);
              try {
                await disableBiometricAuth();
                Alert.alert("Success", `${biometricType} has been disabled.`);
              } catch (err) {
                console.error("Failed to disable biometric auth:", err);
              } finally {
                setIsLoading(false);
              }
            },
          },
        ]
      );
    } else {
      // Enabling biometric auth - this would typically redirect to setup
      Alert.alert(
        "Enable Biometric Authentication",
        "To enable biometric authentication, please sign out and sign back in. You'll be prompted to set it up during login.",
        [{ text: "OK" }]
      );
    }
  };

  if (isInitializing) {
    return <LoadingSpinner message="Loading settings..." />;
  }

  if (!isAvailable) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.unavailableContainer}>
          <Ionicons name="finger-print-outline" size={80} color="#8E8E93" />
          <Text style={styles.unavailableTitle}>
            Biometric Authentication Unavailable
          </Text>
          <Text style={styles.unavailableDescription}>
            Biometric authentication is not available on this device or no
            biometric data is enrolled. Please check your device settings to set
            up biometric authentication.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <View style={styles.header}>
          <Ionicons
            name={
              biometricType.includes("Face")
                ? "face-recognition"
                : "finger-print"
            }
            size={24}
            color="#007AFF"
          />
          <Text style={styles.headerTitle}>{biometricType}</Text>
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Enable {biometricType}</Text>
            <Text style={styles.settingDescription}>
              Use {biometricType} to quickly and securely access your account
            </Text>
          </View>
          <Switch
            value={biometricEnabled}
            onValueChange={handleToggleBiometric}
            disabled={isLoading}
            trackColor={{ false: "#D1D1D6", true: "#007AFF" }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {biometricEnabled && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="shield-checkmark" size={20} color="#34C759" />
              <Text style={styles.infoText}>
                Your biometric data stays on your device
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="lock-closed" size={20} color="#34C759" />
              <Text style={styles.infoText}>
                Credentials are encrypted and secure
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="time" size={20} color="#34C759" />
              <Text style={styles.infoText}>
                Quick access without typing passwords
              </Text>
            </View>
          </View>
        </View>
      )}

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner message="Updating settings..." />
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  section: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1C1C1E",
    marginLeft: 12,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#1C1C1E",
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: "#8E8E93",
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1C1C1E",
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: "#F2F2F7",
    borderRadius: 8,
    padding: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#1C1C1E",
    marginLeft: 8,
    flex: 1,
  },
  unavailableContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  unavailableTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1C1C1E",
    marginTop: 16,
    marginBottom: 12,
    textAlign: "center",
  },
  unavailableDescription: {
    fontSize: 16,
    color: "#8E8E93",
    textAlign: "center",
    lineHeight: 22,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
});
