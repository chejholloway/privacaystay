import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import { AuthService } from "../../services/auth/AuthService";
import { AuthStackParamList } from "../../navigation/types";
import log from "../../utils/logger";

type RegisterScreenNavigationProp = StackNavigationProp<
  AuthStackParamList,
  "Register"
>;

interface Props {
  navigation: RegisterScreenNavigationProp;
}

interface FormData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  inviteCode: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  inviteCode?: string;
}

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { register, isLoading, error, clearError } = useAuth();
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    inviteCode: "",
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (error) {
      Alert.alert("Registration Failed", error, [
        { text: "OK", onPress: clearError },
      ]);
    }
  }, [error, clearError]);

  const validateForm = (): boolean => {
    const errors: FormErrors = {};

    // Full name validation
    if (!formData.fullName.trim()) {
      errors.fullName = "Full name is required";
    } else if (formData.fullName.trim().length < 2) {
      errors.fullName = "Full name must be at least 2 characters";
    }

    // Email validation
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }

    // Password validation
    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      errors.password =
        "Password must contain at least one uppercase letter, one lowercase letter, and one number";
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    // Invite code validation
    if (!formData.inviteCode.trim()) {
      errors.inviteCode = "Invite code is required";
    } else if (formData.inviteCode.trim().length < 6) {
      errors.inviteCode = "Please enter a valid invite code";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    try {
      const credentials = {
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      };

      const nameParts = formData.fullName.trim().split(/\s+/);
      await register({
        firstName: nameParts[0] || "",
        lastName: nameParts.slice(1).join(" "),
        email: credentials.email,
        password: credentials.password,
      });

      // Check if biometric setup should be offered
      const authService = AuthService.getInstance();
      const isBiometricAvailable = await authService.isBiometricAvailable();
      const isBiometricEnabled = await authService.isBiometricEnabled();

      if (isBiometricAvailable && !isBiometricEnabled) {
        // Navigate to biometric setup screen
        navigation.navigate("BiometricSetup", { credentials });
      }
      // Otherwise, navigation will be handled by the auth state change
    } catch (err) {
      // Error is handled by the useAuth hook and displayed via Alert
      log.error("Registration error:", err);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear field error when user starts typing
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Creating your account..." />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join our vacation rental community
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Full Name"
            value={formData.fullName}
            onChangeText={(value) => handleInputChange("fullName", value)}
            placeholder="Enter your full name"
            autoCapitalize="words"
            error={formErrors.fullName}
          />

          <Input
            label="Email"
            value={formData.email}
            onChangeText={(value) => handleInputChange("email", value)}
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={formErrors.email}
          />

          <Input
            label="Password"
            value={formData.password}
            onChangeText={(value) => handleInputChange("password", value)}
            placeholder="Create a password"
            secureTextEntry
            showPasswordToggle
            error={formErrors.password}
          />

          <Input
            label="Confirm Password"
            value={formData.confirmPassword}
            onChangeText={(value) =>
              handleInputChange("confirmPassword", value)
            }
            placeholder="Confirm your password"
            secureTextEntry
            showPasswordToggle
            error={formErrors.confirmPassword}
          />

          <Input
            label="Invite Code"
            value={formData.inviteCode}
            onChangeText={(value) => handleInputChange("inviteCode", value)}
            placeholder="Enter your invite code"
            autoCapitalize="characters"
            error={formErrors.inviteCode}
          />

          <Button
            title="Create Account"
            onPress={handleRegister}
            loading={isLoading}
            style={styles.registerButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Button
            title="Sign In"
            onPress={() => navigation.navigate("Login")}
            variant="outline"
            style={styles.signInButton}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    alignItems: "center",
    marginTop: 40,
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1C1C1E",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#8E8E93",
    textAlign: "center",
  },
  form: {
    flex: 1,
  },
  registerButton: {
    marginTop: 20,
  },
  footer: {
    alignItems: "center",
    marginTop: 30,
  },
  footerText: {
    fontSize: 16,
    color: "#8E8E93",
    marginBottom: 16,
  },
  signInButton: {
    width: "100%",
  },
});
