import type { APIClientConfig } from "./types";
export interface MobileAPIConfig extends APIClientConfig {
    enableOfflineQueue?: boolean;
    maxOfflineActions?: number;
    autoRetryOnNetworkRestore?: boolean;
    tokenRefreshEndpoint?: string;
}
/**
 * Create mobile-optimized API client configuration
 */
export declare function createMobileConfig(environment?: 'development' | 'staging' | 'production', overrides?: Partial<MobileAPIConfig>): MobileAPIConfig;
/**
 * Create authenticated mobile config with token
 */
export declare function createAuthenticatedMobileConfig(baseConfig: MobileAPIConfig, token: string): MobileAPIConfig;
/**
 * Create mobile config with custom interceptors
 */
export declare function createMobileConfigWithInterceptors(baseConfig: MobileAPIConfig, interceptors: {
    onRequest?: (config: any) => any;
    onResponse?: (response: any) => any;
    onError?: (error: any) => void;
}): MobileAPIConfig;
/**
 * Default mobile configuration for different environments
 */
export declare const mobileConfigs: {
    development: MobileAPIConfig;
    staging: MobileAPIConfig;
    production: MobileAPIConfig;
};
