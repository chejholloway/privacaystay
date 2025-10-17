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

// Auth types are now in src/auth.ts and re-exported from src/index.ts
