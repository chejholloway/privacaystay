"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultConfig = void 0;
exports.getConfig = getConfig;
exports.createAuthenticatedConfig = createAuthenticatedConfig;
exports.createConfigWithInterceptors = createConfigWithInterceptors;
exports.defaultConfig = {
    development: {
        baseURL: 'http://localhost:3000/api',
        timeout: 10000,
        retries: 3,
        headers: {
            'Content-Type': 'application/json',
        },
    },
    staging: {
        baseURL: 'https://staging-api.vacation-rental.com/api',
        timeout: 15000,
        retries: 3,
        headers: {
            'Content-Type': 'application/json',
        },
    },
    production: {
        baseURL: 'https://api.vacation-rental.com/api',
        timeout: 15000,
        retries: 2,
        headers: {
            'Content-Type': 'application/json',
        },
    },
};
function getConfig(environment = 'development') {
    return exports.defaultConfig[environment];
}
function createAuthenticatedConfig(baseConfig, token) {
    return {
        ...baseConfig,
        headers: {
            ...baseConfig.headers,
            'Authorization': `Bearer ${token}`,
        },
    };
}
function createConfigWithInterceptors(baseConfig, options) {
    return {
        ...baseConfig,
        ...options,
    };
}
