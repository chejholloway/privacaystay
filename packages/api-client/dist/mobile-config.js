"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mobileConfigs = void 0;
exports.createMobileConfig = createMobileConfig;
exports.createAuthenticatedMobileConfig = createAuthenticatedMobileConfig;
exports.createMobileConfigWithInterceptors = createMobileConfigWithInterceptors;
const config_1 = require("./config");
/**
 * Create mobile-optimized API client configuration
 */
function createMobileConfig(environment = 'development', overrides = {}) {
    const baseConfig = (0, config_1.getConfig)(environment);
    return {
        ...baseConfig,
        // Mobile-specific defaults
        timeout: 15000, // Longer timeout for mobile networks
        retries: 3,
        enableOfflineQueue: true,
        maxOfflineActions: 100,
        autoRetryOnNetworkRestore: true,
        tokenRefreshEndpoint: '/auth/refresh',
        // Request interceptor for mobile-specific headers
        onRequest: async (config) => {
            const mobileHeaders = {
                'User-Agent': 'VacationRental-Mobile/1.0',
                'X-Platform': 'mobile',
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
            console.warn('Mobile API Error:', {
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
function createAuthenticatedMobileConfig(baseConfig, token) {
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
function createMobileConfigWithInterceptors(baseConfig, interceptors) {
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
exports.mobileConfigs = {
    development: createMobileConfig('development'),
    staging: createMobileConfig('staging'),
    production: createMobileConfig('production', {
        // Production-specific overrides
        timeout: 20000,
        retries: 2,
        maxOfflineActions: 50,
    }),
};
