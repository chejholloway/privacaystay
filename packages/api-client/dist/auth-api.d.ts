import type { User, AuthTokens } from '@vacation-rental/shared-types';
import { BaseAPIClient } from './base-api-client';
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
export declare abstract class AuthAPI extends BaseAPIClient {
    /**
     * Sign in with email and password
     */
    signIn(params: SignInParams): Promise<AuthResponse>;
    /**
     * Sign up new user
     */
    signUp(params: SignUpParams): Promise<AuthResponse>;
    /**
     * Sign out current user
     */
    signOut(): Promise<void>;
    /**
     * Refresh access token
     */
    refreshToken(params: RefreshTokenParams): Promise<AuthTokens>;
    /**
     * Request password reset
     */
    requestPasswordReset(params: PasswordResetParams): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Confirm password reset with token
     */
    confirmPasswordReset(params: PasswordResetConfirmParams): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Verify email address
     */
    verifyEmail(token: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Resend email verification
     */
    resendEmailVerification(): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Check if user is authenticated
     */
    checkAuth(): Promise<User>;
    /**
     * Sign in with social provider (OAuth)
     */
    signInWithProvider(provider: 'google' | 'facebook' | 'apple', token: string): Promise<AuthResponse>;
    /**
     * Link social account to existing user
     */
    linkSocialAccount(provider: 'google' | 'facebook' | 'apple', token: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Unlink social account
     */
    unlinkSocialAccount(provider: 'google' | 'facebook' | 'apple'): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Enable two-factor authentication
     */
    enableTwoFactor(): Promise<{
        secret: string;
        qrCode: string;
        backupCodes: string[];
    }>;
    /**
     * Confirm two-factor authentication setup
     */
    confirmTwoFactor(code: string): Promise<{
        success: boolean;
        backupCodes: string[];
    }>;
    /**
     * Disable two-factor authentication
     */
    disableTwoFactor(code: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Verify two-factor authentication code
     */
    verifyTwoFactor(code: string): Promise<AuthTokens>;
}
