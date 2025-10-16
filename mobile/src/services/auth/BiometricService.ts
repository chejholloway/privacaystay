import * as LocalAuthentication from "expo-local-authentication";
import { BiometricAuthResult } from "@vacation-rental/shared-types";
import log from "../../utils/logger";

export class BiometricService {
  private static instance: BiometricService;

  private constructor() {}

  static getInstance(): BiometricService {
    if (!BiometricService.instance) {
      BiometricService.instance = new BiometricService();
    }
    return BiometricService.instance;
  }

  // Check if biometric authentication is available on the device
  async isAvailable(): Promise<boolean> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      return hasHardware && isEnrolled;
    } catch (error) {
      log.error("Error checking biometric availability:", error);
      return false;
    }
  }

  // Get available biometric types
  async getSupportedTypes(): Promise<LocalAuthentication.AuthenticationType[]> {
    try {
      return await LocalAuthentication.supportedAuthenticationTypesAsync();
    } catch (error) {
      log.error("Error getting supported biometric types:", error);
      return [];
    }
  }

  // Get a user-friendly description of available biometric types
  async getBiometricTypeDescription(): Promise<string> {
    try {
      const types = await this.getSupportedTypes();

      if (
        types.includes(
          LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
        )
      ) {
        return "Face ID";
      } else if (
        types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
      ) {
        return "Touch ID";
      } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        return "Iris Recognition";
      } else {
        return "Biometric Authentication";
      }
    } catch (error) {
      log.error("Error getting biometric type description:", error);
      return "Biometric Authentication";
    }
  }

  // Authenticate using biometrics
  async authenticate(reason?: string): Promise<BiometricAuthResult> {
    try {
      const isAvailable = await this.isAvailable();
      if (!isAvailable) {
        return {
          success: false,
          error: "Biometric authentication is not available on this device",
        };
      }

      const biometricType = await this.getBiometricTypeDescription();
      const defaultReason = `Use ${biometricType} to authenticate`;

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: reason || defaultReason,
        cancelLabel: "Cancel",
        fallbackLabel: "Use Password",
        disableDeviceFallback: false,
      });

      if (result.success) {
        return { success: true };
      } else {
        let error = "Authentication failed";
        let warning: string | undefined;

        switch (result.error) {
          case "user_cancel":
            error = "Authentication was cancelled";
            break;
          case "user_fallback":
            error = "User chose to use password instead";
            break;
          case "system_cancel":
            error = "Authentication was cancelled by the system";
            break;
          case "passcode_not_set":
            error = "No passcode is set on this device";
            warning =
              "Please set up a passcode in your device settings to use biometric authentication";
            break;
          case "biometric_not_available":
            error = "Biometric authentication is not available";
            warning = "Please check your device settings and try again";
            break;
          case "biometric_not_enrolled":
            error = "No biometric data is enrolled";
            warning = "Please enroll your biometric data in device settings";
            break;
          case "biometric_locked_out":
            error = "Biometric authentication is temporarily locked";
            warning =
              "Too many failed attempts. Please try again later or use your passcode";
            break;
          case "app_cancel":
            error = "Authentication was cancelled by the app";
            break;
          case "invalid_context":
            error = "Invalid authentication context";
            break;
          case "not_interactive":
            error = "Authentication requires user interaction";
            break;
          default:
            error = "Authentication failed";
            warning = "Please try again or use your password";
        }

        return {
          success: false,
          error,
          warning,
        };
      }
    } catch (error) {
      log.error("Biometric authentication error:", error);
      return {
        success: false,
        error: "An unexpected error occurred during authentication",
      };
    }
  }

  // Check if biometric authentication should be prompted
  async shouldPromptForBiometric(): Promise<boolean> {
    try {
      const isAvailable = await this.isAvailable();
      if (!isAvailable) return false;

      // Check if user has previously enabled biometric auth
      // This would be stored in AuthService
      return true; // For now, always prompt if available
    } catch (error) {
      log.error("Error checking if should prompt for biometric:", error);
      return false;
    }
  }

  // Get security level information
  async getSecurityLevel(): Promise<LocalAuthentication.SecurityLevel> {
    try {
      return await LocalAuthentication.getEnrolledLevelAsync();
    } catch (error) {
      log.error("Error getting security level:", error);
      return LocalAuthentication.SecurityLevel.NONE;
    }
  }
}
