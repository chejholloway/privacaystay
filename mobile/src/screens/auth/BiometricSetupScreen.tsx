import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "../../components/common/Button";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import { AuthService } from "../../services/auth/AuthService";
import { LoginCredentials } from "@vacation-rental/shared-types";
import log from "../../utils/logger";

interface Props {
  credentials: LoginCredentials;
  onComplete: () => void;
  onSkip: () => void;
}

export const BiometricSetupScreen: React.FC<Props> = ({
  credentials,
  onComplete,
  onSkip,
}) => {
  const { enableBiometricAuth, error, clearError } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [biometricType, setBiometricType] = useState<string>(
    "Biometric Authentication"
  );
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  useEffect(() => {
    if (error) {
      Alert.alert("Setup Failed", error, [{ text: "OK", onPress: clearError }]);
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
      log.error("Error checking biometric availability:", error);
      setIsAvailable(false);
    }
  };

  const handleEnableBiometric = async () => {
    setIsLoading(true);
    try {
      await enableBiometricAuth(credentials);
      Alert.alert(
        "Success",
        `${biometricType} has been enabled for your account.`,
        [{ text: "OK", onPress: onComplete }]
      );
    } catch (err) {
      log.error("Failed to enable biometric auth:", err);
      // Error is handled by useAuth hook
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAvailable) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Ionicons name="finger-print-outline" size={80} color="#8E8E93" />
          <Text style={styles.title}>Biometric Authentication Unavailable</Text>
          <Text style={styles.description}>
            Biometric authentication is not available on this device or no
            biometric data is enrolled.
          </Text>
          <Button title="Continue" onPress={onComplete} style={styles.button} />
        </View>
      </View>
    );
  }

  if (isLoading) {
    return <LoadingSpinner message={`Setting up ${biometricType}...`} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons
          name={
            biometricType.includes("Face")
              ? "scan-outline"
              : "finger-print-outline"
          }
          size={80}
          color="#007AFF"
        />
        <Text style={styles.title}>Enable {biometricType}</Text>
        <Text style={styles.description}>
          Use {biometricType} for quick and secure access to your account. Your
          biometric data stays on your device and is never shared.
        </Text>

        <View style={styles.benefits}>
          <View style={styles.benefit}>
            <Ionicons name="checkmark-circle" size={20} color="#34C759" />
            <Text style={styles.benefitText}>Quick access to your account</Text>
          </View>
          <View style={styles.benefit}>
            <Ionicons name="checkmark-circle" size={20} color="#34C759" />
            <Text style={styles.benefitText}>Enhanced security</Text>
          </View>
          <View style={styles.benefit}>
            <Ionicons name="checkmark-circle" size={20} color="#34C759" />
            <Text style={styles.benefitText}>Data stays on your device</Text>
          </View>
        </View>

        <Button
          title={`Enable ${biometricType}`}
          onPress={handleEnableBiometric}
          loading={isLoading}
          style={styles.button}
        />

        <Button
          title="Skip for Now"
          onPress={onSkip}
          variant="outline"
          style={styles.skipButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1C1C1E",
    marginTop: 20,
    marginBottom: 16,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    color: "#8E8E93",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 30,
  },
  benefits: {
    alignSelf: "stretch",
    marginBottom: 40,
  },
  benefit: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  benefitText: {
    fontSize: 16,
    color: "#1C1C1E",
    marginLeft: 12,
  },
  button: {
    width: "100%",
    marginBottom: 16,
  },
  skipButton: {
    width: "100%",
  },
});
