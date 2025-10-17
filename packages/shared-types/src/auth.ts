// Authentication credential types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// Biometric authentication types
export interface BiometricAuthResult {
  success: boolean;
  error?: string;
  warning?: string;
}

export interface BiometricCapabilities {
  isAvailable: boolean;
  supportedTypes: BiometricType[];
  isEnrolled: boolean;
}

export type BiometricType = 'fingerprint' | 'face' | 'iris' | 'voice';

// Session and token types
export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  token_type: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    avatar?: string | null;
    isHost: boolean;
    createdAt: string;
    updatedAt: string;
  };
}

export interface AuthResponse {
  user: AuthSession['user'];
  session: Omit<AuthSession, 'user'>;
}

// Updated User interface for mobile compatibility
export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  phone?: string | null;
  avatar?: string | null;
  bio?: string | null;
  isAdmin?: boolean;
  isHost: boolean;
  createdAt: string;
  updatedAt: string;
}

// Auth state types
export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  biometricEnabled: boolean;
  error: string | null;
}

// Auth action types
export interface AuthActions {
  login: (credentials: LoginCredentials) => Promise<AuthResponse>;
  register: (credentials: RegisterCredentials) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refreshToken: (token: string) => Promise<{ token: string }>;
  forgotPassword: (request: ForgotPasswordRequest) => Promise<void>;
  resetPassword: (request: ResetPasswordRequest) => Promise<void>;
  changePassword: (request: ChangePasswordRequest) => Promise<void>;
}