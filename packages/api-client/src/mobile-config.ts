import type { APIClientConfig } from "./types";
import { getConfig } from "./config";

export interface MobileAPIConfig extends APIClientConfig {
  enableOfflineQueue?: boolean;
  maxOfflineActions?: number;
  autoRetryOnNetworkRestore?: boolean;
  tokenRefreshEndpoint?: string;
}

/**
 * Create mobile-optimized API client configuration
 */
export function createMobileConfig(
  environment: "development" | "staging" | "production" = "development",
  overrides: Partial<MobileAPIConfig> = {}
): MobileAPIConfig {
  const baseConfig = getConfig(environment);

  return {
    ...baseConfig,
    // Mobile-specific defaults
    timeout: 15000, // Longer timeout for mobile networks
    retries: 3,
    enableOfflineQueue: true,
    maxOfflineActions: 100,
    autoRetryOnNetworkRestore: true,
    tokenRefreshEndpoint: "/auth/refresh",
    // Request interceptor for mobile-specific headers
    onRequest: async (config) => {
      const mobileHeaders = {
        "User-Agent": "VacationRental-Mobile/1.0",
        "X-Platform": "mobile",
        ...config.headers,
      };

      return {
        ...config,
        headers: mobileHeaders,
      };
    },
    // Response interceptor for mobile-specific handling
    onResponse: async (response) => {
      // Add mobile-specific response processing if needed
      return response;
    },
    // Error interceptor for mobile-specific error handling
    onError: async (error) => {
      // Log errors for mobile analytics
      console.warn("Mobile API Error:", {
        code: error.code,
        message: error.message,
        status: error.status,
        timestamp: new Date().toISOString(),
      });
    },
    ...overrides,
  };
}

/**
 * Create authenticated mobile config with token
 */
export function createAuthenticatedMobileConfig(
  baseConfig: MobileAPIConfig,
  token: string
): MobileAPIConfig {
  return {
    ...baseConfig,
    headers: {
      ...baseConfig.headers,
      Authorization: `Bearer ${token}`,
    },
  };
}

/**
 * Create mobile config with custom interceptors
 */
export function createMobileConfigWithInterceptors(
  baseConfig: MobileAPIConfig,
  interceptors: {
    onRequest?: (config: any) => any;
    onResponse?: (response: any) => any;
    onError?: (error: any) => void;
  }
): MobileAPIConfig {
  return {
    ...baseConfig,
    onRequest: interceptors.onRequest || baseConfig.onRequest,
    onResponse: interceptors.onResponse || baseConfig.onResponse,
    onError: interceptors.onError || baseConfig.onError,
  };
}

/**
 * Default mobile configuration for different environments
 */
export const mobileConfigs = {
  development: createMobileConfig("development"),
  staging: createMobileConfig("staging"),
  production: createMobileConfig("production", {
    // Production-specific overrides
    timeout: 20000,
    retries: 2,
    maxOfflineActions: 50,
  }),
};
