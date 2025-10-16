import type { APIClientConfig } from "./types";

export interface EnvironmentConfig {
  development: APIClientConfig;
  staging: APIClientConfig;
  production: APIClientConfig;
}

export const defaultConfig: EnvironmentConfig = {
  development: {
    baseURL: "http://localhost:3000/api",
    timeout: 10000,
    retries: 3,
    headers: {
      "Content-Type": "application/json",
    },
  },
  staging: {
    baseURL: "https://staging-api.vacation-rental.com/api",
    timeout: 15000,
    retries: 3,
    headers: {
      "Content-Type": "application/json",
    },
  },
  production: {
    baseURL: "https://api.vacation-rental.com/api",
    timeout: 15000,
    retries: 2,
    headers: {
      "Content-Type": "application/json",
    },
  },
};

export function getConfig(
  environment: keyof EnvironmentConfig = "development"
): APIClientConfig {
  return defaultConfig[environment];
}

export function createAuthenticatedConfig(
  baseConfig: APIClientConfig,
  token: string
): APIClientConfig {
  return {
    ...baseConfig,
    headers: {
      ...baseConfig.headers,
      Authorization: `Bearer ${token}`,
    },
  };
}

export function createConfigWithInterceptors(
  baseConfig: APIClientConfig,
  options: {
    onRequest?: (config: any) => any;
    onResponse?: (response: any) => any;
    onError?: (error: any) => void;
  }
): APIClientConfig {
  return {
    ...baseConfig,
    ...options,
  };
}
