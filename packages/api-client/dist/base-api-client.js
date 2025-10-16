"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseAPIClient = exports.APIError = void 0;
const types_1 = require("./types");
Object.defineProperty(exports, "APIError", { enumerable: true, get: function () { return types_1.APIError; } });
class BaseAPIClient {
    config;
    retryConfig;
    constructor(config) {
        this.config = {
            timeout: 10000,
            retries: 3,
            ...config,
        };
        this.retryConfig = {
            maxRetries: this.config.retries || 3,
            baseDelay: 1000,
            maxDelay: 10000,
            backoffFactor: 2,
        };
    }
    /**
     * Make HTTP request with retry logic and error handling
     */
    async request(method, endpoint, data, config) {
        const url = `${this.config.baseURL}${endpoint}`;
        const requestConfig = await this.prepareRequestConfig(method, data, config);
        let lastError;
        for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
            try {
                const response = await this.executeRequest(url, requestConfig);
                if (this.config.onResponse) {
                    return await this.config.onResponse(response);
                }
                return response;
            }
            catch (error) {
                lastError = error;
                if (attempt === this.retryConfig.maxRetries ||
                    !this.shouldRetry(error)) {
                    break;
                }
                await this.delay(this.calculateRetryDelay(attempt));
            }
        }
        const apiError = this.createAPIError(lastError);
        if (this.config.onError) {
            await this.config.onError(apiError);
        }
        throw apiError;
    }
    /**
     * Prepare request configuration
     */
    async prepareRequestConfig(method, data, config) {
        let requestConfig = {
            headers: {
                "Content-Type": "application/json",
                ...this.config.headers,
                ...config?.headers,
            },
            timeout: config?.timeout || this.config.timeout,
            ...config,
        };
        // Add method and data to config
        requestConfig.method = method;
        if (data) {
            requestConfig.body = JSON.stringify(data);
        }
        if (this.config.onRequest) {
            requestConfig = await this.config.onRequest(requestConfig);
        }
        return requestConfig;
    }
    /**
     * Determine if request should be retried
     */
    shouldRetry(error) {
        // Don't retry client errors (4xx) except for specific cases
        if (error.status && error.status >= 400 && error.status < 500) {
            // Retry on 408 (timeout), 429 (rate limit), and network errors
            return error.status === 408 || error.status === 429;
        }
        // Retry on server errors (5xx) and network errors
        return true;
    }
    /**
     * Calculate delay for retry with exponential backoff
     */
    calculateRetryDelay(attempt) {
        const delay = this.retryConfig.baseDelay *
            Math.pow(this.retryConfig.backoffFactor, attempt);
        return Math.min(delay, this.retryConfig.maxDelay);
    }
    /**
     * Create standardized API error
     */
    createAPIError(error) {
        if (error instanceof types_1.APIError) {
            return error;
        }
        // Handle different types of errors
        if (error.name === "TypeError" && error.message.includes("fetch")) {
            return new types_1.APIError("NETWORK_ERROR", "Network connection failed", 0, error);
        }
        if (error.name === "AbortError" || error.message.includes("timeout")) {
            return new types_1.APIError("TIMEOUT_ERROR", "Request timeout", 408, error);
        }
        return new types_1.APIError("UNKNOWN_ERROR", error.message, 500, error);
    }
    /**
     * Delay utility for retries
     */
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    /**
     * GET request helper
     */
    get(endpoint, config) {
        return this.request("GET", endpoint, undefined, config);
    }
    /**
     * POST request helper
     */
    post(endpoint, data, config) {
        return this.request("POST", endpoint, data, config);
    }
    /**
     * PUT request helper
     */
    put(endpoint, data, config) {
        return this.request("PUT", endpoint, data, config);
    }
    /**
     * DELETE request helper
     */
    delete(endpoint, config) {
        return this.request("DELETE", endpoint, undefined, config);
    }
    /**
     * PATCH request helper
     */
    patch(endpoint, data, config) {
        return this.request("PATCH", endpoint, data, config);
    }
}
exports.BaseAPIClient = BaseAPIClient;
