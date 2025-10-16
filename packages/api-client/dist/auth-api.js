"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthAPI = void 0;
const base_api_client_1 = require("./base-api-client");
class AuthAPI extends base_api_client_1.BaseAPIClient {
    /**
     * Sign in with email and password
     */
    async signIn(params) {
        const response = await this.post("/auth/signin", params);
        return response.data;
    }
    /**
     * Sign up new user
     */
    async signUp(params) {
        const response = await this.post("/auth/signup", params);
        return response.data;
    }
    /**
     * Sign out current user
     */
    async signOut() {
        await this.post("/auth/signout");
    }
    /**
     * Refresh access token
     */
    async refreshToken(params) {
        const response = await this.post("/auth/refresh", params);
        return response.data;
    }
    /**
     * Request password reset
     */
    async requestPasswordReset(params) {
        const response = await this.post("/auth/password-reset", params);
        return response.data;
    }
    /**
     * Confirm password reset with token
     */
    async confirmPasswordReset(params) {
        const response = await this.post("/auth/password-reset/confirm", params);
        return response.data;
    }
    /**
     * Verify email address
     */
    async verifyEmail(token) {
        const response = await this.post("/auth/verify-email", { token });
        return response.data;
    }
    /**
     * Resend email verification
     */
    async resendEmailVerification() {
        const response = await this.post("/auth/verify-email/resend");
        return response.data;
    }
    /**
     * Check if user is authenticated
     */
    async checkAuth() {
        const response = await this.get("/auth/me");
        return response.data;
    }
    /**
     * Sign in with social provider (OAuth)
     */
    async signInWithProvider(provider, token) {
        const response = await this.post(`/auth/${provider}`, {
            token,
        });
        return response.data;
    }
    /**
     * Link social account to existing user
     */
    async linkSocialAccount(provider, token) {
        const response = await this.post(`/auth/link/${provider}`, { token });
        return response.data;
    }
    /**
     * Unlink social account
     */
    async unlinkSocialAccount(provider) {
        const response = await this.delete(`/auth/link/${provider}`);
        return response.data;
    }
    /**
     * Enable two-factor authentication
     */
    async enableTwoFactor() {
        const response = await this.post("/auth/2fa/enable");
        return response.data;
    }
    /**
     * Confirm two-factor authentication setup
     */
    async confirmTwoFactor(code) {
        const response = await this.post("/auth/2fa/confirm", { code });
        return response.data;
    }
    /**
     * Disable two-factor authentication
     */
    async disableTwoFactor(code) {
        const response = await this.post("/auth/2fa/disable", { code });
        return response.data;
    }
    /**
     * Verify two-factor authentication code
     */
    async verifyTwoFactor(code) {
        const response = await this.post("/auth/2fa/verify", { code });
        return response.data;
    }
}
exports.AuthAPI = AuthAPI;
