import * as SecureStore from "expo-secure-store";
import {
  AuthTokens,
  User,
  LoginCredentials,
  RegisterCredentials,
  BiometricAuthResult,
} from "@vacation-rental/shared-types";
import { ApiClient } from "@vacation-rental/api-client";
import { BiometricService } from "./BiometricService";

const TOKEN_KEY = "auth_tokens";
const USER_KEY = "user_data";
const BIOMETRIC_KEY = "biometric_enabled";
const BIOMETRIC_CREDENTIALS_KEY = "biometric_credentials";

export class AuthService {
  private static instance: AuthService;
  private apiClient: ApiClient;
  private biometricService: BiometricService;

  private constructor() {
    // In production, this would come from environment variables
    const baseUrl = __DEV__
      ? "http://localhost:3000"
      : "https://your-api-domain.com";

    this.apiClient = new ApiClient({
      baseUrl,
      getAuthToken: async () => {
        const tokens = await this.getTokens();
        return tokens?.accessToken || null;
      },
      onTokenExpired: () => {
        // Clear tokens when they expire
        this.clearTokens();
        this.clearUser();
      },
    });

    this.biometricService = BiometricService.getInstance();
  }

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Token Management
  async storeTokens(tokens: AuthTokens): Promise<void> {
    try {
      await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(tokens));
    } catch (error) {
      console.error("Failed to store tokens:", error);
      throw new Error("Failed to store authentication tokens");
    }
  }

  async getTokens(): Promise<AuthTokens | null> {
    try {
      const tokensString = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!tokensString) return null;

      const tokens: AuthTokens = JSON.parse(tokensString);

      // Check if tokens are expired
      if (tokens.expiresAt <= Date.now()) {
        await this.clearTokens();
        return null;
      }

      return tokens;
    } catch (error) {
      console.error("Failed to retrieve tokens:", error);
      return null;
    }
  }

  async clearTokens(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch (error) {
      console.error("Failed to clear tokens:", error);
    }
  }

  // User Data Management
  async storeUser(user: User): Promise<void> {
    try {
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error("Failed to store user data:", error);
      throw new Error("Failed to store user data");
    }
  }

  async getUser(): Promise<User | null> {
    try {
      const userString = await SecureStore.getItemAsync(USER_KEY);
      return userString ? JSON.parse(userString) : null;
    } catch (error) {
      console.error("Failed to retrieve user data:", error);
      return null;
    }
  }

  async clearUser(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(USER_KEY);
    } catch (error) {
      console.error("Failed to clear user data:", error);
    }
  }

  // Biometric Settings
  async setBiometricEnabled(enabled: boolean): Promise<void> {
    try {
      await SecureStore.setItemAsync(BIOMETRIC_KEY, enabled.toString());
    } catch (error) {
      console.error("Failed to store biometric setting:", error);
    }
  }

  async isBiometricEnabled(): Promise<boolean> {
    try {
      const enabled = await SecureStore.getItemAsync(BIOMETRIC_KEY);
      return enabled === "true";
    } catch (error) {
      console.error("Failed to retrieve biometric setting:", error);
      return false;
    }
  }

  // Authentication API calls
  async login(
    credentials: LoginCredentials
  ): Promise<{ user: User; tokens: AuthTokens }> {
    try {
      const data = await this.apiClient.login(credentials);

      // Create tokens object from response
      const tokens: AuthTokens = {
        accessToken: data.session?.access_token || data.session?.accessToken,
        refreshToken: data.session?.refresh_token || data.session?.refreshToken,
        expiresAt: data.session?.expires_at
          ? data.session.expires_at * 1000
          : Date.now() + 24 * 60 * 60 * 1000, // 24 hours default
      };

      return {
        user: data.user,
        tokens,
      };
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  }

  async register(
    credentials: RegisterCredentials
  ): Promise<{ user: User; tokens: AuthTokens }> {
    try {
      const data = await this.apiClient.register(credentials);

      // Create tokens object from response
      const tokens: AuthTokens = {
        accessToken: data.session?.access_token || data.session?.accessToken,
        refreshToken: data.session?.refresh_token || data.session?.refreshToken,
        expiresAt: data.session?.expires_at
          ? data.session.expires_at * 1000
          : Date.now() + 24 * 60 * 60 * 1000,
      };

      return {
        user: data.user,
        tokens,
      };
    } catch (error) {
      console.error("Registration error:", error);
      throw error;
    }
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const data = await this.apiClient.refreshToken(refreshToken);

      const tokens: AuthTokens = {
        accessToken: data.session?.access_token || data.session?.accessToken,
        refreshToken: data.session?.refresh_token || data.session?.refreshToken,
        expiresAt: data.session?.expires_at
          ? data.session.expires_at * 1000
          : Date.now() + 24 * 60 * 60 * 1000,
      };

      await this.storeTokens(tokens);
      return tokens;
    } catch (error) {
      console.error("Token refresh error:", error);
      await this.clearTokens();
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await this.apiClient.logout();
    } catch (error) {
      console.error("Logout API call failed:", error);
      // Continue with local cleanup even if API call fails
    } finally {
      // Always clear local data
      await this.clearTokens();
      await this.clearUser();
    }
  }

  // Token validation and refresh logic
  async getValidTokens(): Promise<AuthTokens | null> {
    const tokens = await this.getTokens();
    if (!tokens) return null;

    // If tokens expire within 5 minutes, try to refresh
    const fiveMinutesFromNow = Date.now() + 5 * 60 * 1000;
    if (tokens.expiresAt <= fiveMinutesFromNow) {
      try {
        return await this.refreshToken(tokens.refreshToken);
      } catch (error) {
        console.error("Failed to refresh tokens:", error);
        return null;
      }
    }

    return tokens;
  }

  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    const tokens = await this.getValidTokens();
    const user = await this.getUser();
    return !!(tokens && user);
  }

  // Biometric Authentication Methods
  async isBiometricAvailable(): Promise<boolean> {
    return await this.biometricService.isAvailable();
  }

  async getBiometricTypeDescription(): Promise<string> {
    return await this.biometricService.getBiometricTypeDescription();
  }

  async storeBiometricCredentials(
    credentials: LoginCredentials
  ): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        BIOMETRIC_CREDENTIALS_KEY,
        JSON.stringify(credentials)
      );
    } catch (error) {
      console.error("Failed to store biometric credentials:", error);
      throw new Error("Failed to store biometric credentials");
    }
  }

  async getBiometricCredentials(): Promise<LoginCredentials | null> {
    try {
      const credentialsString = await SecureStore.getItemAsync(
        BIOMETRIC_CREDENTIALS_KEY
      );
      return credentialsString ? JSON.parse(credentialsString) : null;
    } catch (error) {
      console.error("Failed to retrieve biometric credentials:", error);
      return null;
    }
  }

  async clearBiometricCredentials(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(BIOMETRIC_CREDENTIALS_KEY);
    } catch (error) {
      console.error("Failed to clear biometric credentials:", error);
    }
  }

  async authenticateWithBiometric(): Promise<
    BiometricAuthResult & { user?: User; tokens?: AuthTokens }
  > {
    try {
      const biometricResult = await this.biometricService.authenticate(
        "Authenticate to access your account"
      );

      if (!biometricResult.success) {
        // Handle specific biometric errors
        if (biometricResult.error?.includes("cancelled")) {
          return {
            success: false,
            error: "Authentication was cancelled",
          };
        }

        if (biometricResult.error?.includes("locked")) {
          return {
            success: false,
            error: "Biometric authentication is temporarily locked",
            warning: "Please try again later or use your password",
          };
        }

        return biometricResult;
      }

      // Get stored credentials
      const credentials = await this.getBiometricCredentials();
      if (!credentials) {
        return {
          success: false,
          error:
            "No biometric credentials found. Please log in with your password first.",
          warning: "You may need to set up biometric authentication again",
        };
      }

      // Authenticate with stored credentials
      try {
        const { user, tokens } = await this.login(credentials);
        return {
          success: true,
          user,
          tokens,
        };
      } catch (loginError) {
        // If login fails, clear biometric credentials as they may be invalid
        await this.clearBiometricCredentials();
        await this.setBiometricEnabled(false);

        return {
          success: false,
          error: "Stored credentials are no longer valid",
          warning:
            "Please log in with your password and set up biometric authentication again",
        };
      }
    } catch (error) {
      console.error("Biometric authentication error:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Biometric authentication failed",
      };
    }
  }

  async enableBiometricAuth(
    credentials: LoginCredentials
  ): Promise<BiometricAuthResult> {
    try {
      // First check if biometric is available
      const isAvailable = await this.isBiometricAvailable();
      if (!isAvailable) {
        return {
          success: false,
          error: "Biometric authentication is not available on this device",
        };
      }

      // Authenticate with biometric to confirm user consent
      const biometricType = await this.getBiometricTypeDescription();
      const authResult = await this.biometricService.authenticate(
        `Enable ${biometricType} for quick access to your account`
      );

      if (!authResult.success) {
        return authResult;
      }

      // Store credentials securely
      await this.storeBiometricCredentials(credentials);
      await this.setBiometricEnabled(true);

      return { success: true };
    } catch (error) {
      console.error("Error enabling biometric auth:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to enable biometric authentication",
      };
    }
  }

  async disableBiometricAuth(): Promise<void> {
    try {
      await Promise.all([
        this.clearBiometricCredentials(),
        this.setBiometricEnabled(false),
      ]);
    } catch (error) {
      console.error("Error disabling biometric auth:", error);
      throw new Error("Failed to disable biometric authentication");
    }
  }
}
