import type {
  User,
  AuthTokens,
  APIResponse,
} from "@vacation-rental/shared-types";
import { BaseAPIClient } from "./base-api-client";

export interface SignInParams {
  email: string;
  password: string;
}

export interface SignUpParams {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
}

export interface PasswordResetParams {
  email: string;
}

export interface PasswordResetConfirmParams {
  token: string;
  newPassword: string;
}

export interface RefreshTokenParams {
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

export abstract class AuthAPI extends BaseAPIClient {
  /**
   * Sign in with email and password
   */
  async signIn(params: SignInParams): Promise<AuthResponse> {
    const response = await this.post<AuthResponse>("/auth/signin", params);
    return response.data;
  }

  /**
   * Sign up new user
   */
  async signUp(params: SignUpParams): Promise<AuthResponse> {
    const response = await this.post<AuthResponse>("/auth/signup", params);
    return response.data;
  }

  /**
   * Sign out current user
   */
  async signOut(): Promise<void> {
    await this.post("/auth/signout");
  }

  /**
   * Refresh access token
   */
  async refreshToken(params: RefreshTokenParams): Promise<AuthTokens> {
    const response = await this.post<AuthTokens>("/auth/refresh", params);
    return response.data;
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(params: PasswordResetParams): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.post<any>("/auth/password-reset", params);
    return response.data;
  }

  /**
   * Confirm password reset with token
   */
  async confirmPasswordReset(params: PasswordResetConfirmParams): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.post<any>(
      "/auth/password-reset/confirm",
      params
    );
    return response.data;
  }

  /**
   * Verify email address
   */
  async verifyEmail(token: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.post<any>("/auth/verify-email", { token });
    return response.data;
  }

  /**
   * Resend email verification
   */
  async resendEmailVerification(): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.post<any>("/auth/verify-email/resend");
    return response.data;
  }

  /**
   * Check if user is authenticated
   */
  async checkAuth(): Promise<User> {
    const response = await this.get<User>("/auth/me");
    return response.data;
  }

  /**
   * Sign in with social provider (OAuth)
   */
  async signInWithProvider(
    provider: "google" | "facebook" | "apple",
    token: string
  ): Promise<AuthResponse> {
    const response = await this.post<AuthResponse>(`/auth/${provider}`, {
      token,
    });
    return response.data;
  }

  /**
   * Link social account to existing user
   */
  async linkSocialAccount(
    provider: "google" | "facebook" | "apple",
    token: string
  ): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.post<any>(`/auth/link/${provider}`, { token });
    return response.data;
  }

  /**
   * Unlink social account
   */
  async unlinkSocialAccount(
    provider: "google" | "facebook" | "apple"
  ): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.delete<any>(`/auth/link/${provider}`);
    return response.data;
  }

  /**
   * Enable two-factor authentication
   */
  async enableTwoFactor(): Promise<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
  }> {
    const response = await this.post<any>("/auth/2fa/enable");
    return response.data;
  }

  /**
   * Confirm two-factor authentication setup
   */
  async confirmTwoFactor(code: string): Promise<{
    success: boolean;
    backupCodes: string[];
  }> {
    const response = await this.post<any>("/auth/2fa/confirm", { code });
    return response.data;
  }

  /**
   * Disable two-factor authentication
   */
  async disableTwoFactor(code: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await this.post<any>("/auth/2fa/disable", { code });
    return response.data;
  }

  /**
   * Verify two-factor authentication code
   */
  async verifyTwoFactor(code: string): Promise<AuthTokens> {
    const response = await this.post<AuthTokens>("/auth/2fa/verify", { code });
    return response.data;
  }
}
