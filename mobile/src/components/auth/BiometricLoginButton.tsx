import React, { useState, useEffect } from "react";
import { TouchableOpacity, Text, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../hooks/useAuth";
import { AuthService } from "../../services/auth/AuthService";
import log from "../../utils/logger";

export const BiometricLoginButton: React.FC = () => {
  const { loginWithBiometric, biometricEnabled, clearError } = useAuth();
  const [isAvailable, setIsAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<string>(
    "Biometric Authentication"
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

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
      log.error("Error checking biometric availability:", error);
      setIsAvailable(false);
    }
  };

  const handleBiometricLogin = async () => {
    setIsLoading(true);
    try {
      await loginWithBiometric();
      // Navigation will be handled by auth state change
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Biometric authentication failed";

      // Check if this is a cancellation error (user cancelled)
      if (errorMessage.includes("cancelled")) {
        // Don't show an alert for user cancellation
        clearError();
        return;
      }

      // Show error with appropriate title and message
      const title = errorMessage.includes("locked")
        ? "Authentication Locked"
        : errorMessage.includes("credentials")
          ? "Setup Required"
          : "Authentication Failed";

      Alert.alert(title, errorMessage, [{ text: "OK", onPress: clearError }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show the button if biometric is not available or not enabled
  if (!isAvailable || !biometricEnabled) {
    return null;
  }

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={handleBiometricLogin}
      disabled={isLoading}
      activeOpacity={0.8}
    >
      <Ionicons
        name={biometricType.includes("Face") ? "scan" : "finger-print"}
        size={24}
        color="#007AFF"
      />
      <Text style={styles.text}>
        {isLoading ? "Authenticating..." : `Sign in with ${biometricType}`}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#007AFF",
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    marginTop: 16,
  },
  text: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007AFF",
    marginLeft: 8,
  },
});
