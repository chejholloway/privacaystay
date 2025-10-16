// Re-export all types from the main types directory
export * from "../../types/index";

// Mobile-specific authentication types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface UserSession {
  user: User;
  tokens: AuthTokens;
  preferences: UserPreferences;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  biometricEnabled: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  fullName: string;
  inviteCode: string;
}

export interface BiometricAuthResult {
  success: boolean;
  error?: string;
  warning?: string;
}
