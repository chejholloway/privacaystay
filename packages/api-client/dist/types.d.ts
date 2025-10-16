import type { APIResponse as SharedAPIResponse } from '@vacation-rental/shared-types';
export type APIResponse<T = any> = SharedAPIResponse<T>;
export interface RequestConfig {
    headers?: Record<string, string>;
    timeout?: number;
    retries?: number;
    cache?: boolean;
}
export interface APIClientConfig {
    baseURL: string;
    timeout?: number;
    retries?: number;
    headers?: Record<string, string>;
    onRequest?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
    onResponse?: <T>(response: APIResponse<T>) => APIResponse<T> | Promise<APIResponse<T>>;
    onError?: (error: APIError) => void | Promise<void>;
}
export declare class APIError extends Error {
    code: string;
    status?: number | undefined;
    details?: any | undefined;
    constructor(code: string, message: string, status?: number | undefined, details?: any | undefined);
}
export interface NetworkStatus {
    isOnline: boolean;
    connectionType?: 'wifi' | 'cellular' | 'ethernet' | 'unknown';
}
export interface RetryConfig {
    maxRetries: number;
    baseDelay: number;
    maxDelay: number;
    backoffFactor: number;
}
