import type { APIResponse as SharedAPIResponse } from "@vacation-rental/shared-types";
export interface APIResponse<T = any> extends SharedAPIResponse<T> {
    status?: number;
    timestamp?: string;
}
export interface RequestConfig {
    headers?: Record<string, string>;
    timeout?: number;
    retries?: number;
    cache?: boolean;
    requireAuth?: boolean;
}
export interface APIClientConfig {
    baseURL: string;
    timeout?: number;
    retries?: number;
    headers?: Record<string, string>;
    onRequest?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
    onResponse?: <T>(response: APIResponse<T>) => APIResponse<T> | Promise<APIResponse<T>>;
    onError?: (error: APIError) => void | Promise<void>;
    enableOfflineQueue?: boolean;
    maxOfflineActions?: number;
    tokenRefreshEndpoint?: string;
    autoRetryOnNetworkRestore?: boolean;
}
export declare class APIError extends Error {
    code: string;
    status?: number | undefined;
    details?: any | undefined;
    constructor(code: string, message: string, status?: number | undefined, details?: any | undefined);
}
export interface NetworkStatus {
    isOnline: boolean;
    connectionType?: "wifi" | "cellular" | "ethernet" | "unknown";
}
export interface RetryConfig {
    maxRetries: number;
    baseDelay: number;
    maxDelay: number;
    backoffFactor: number;
}
