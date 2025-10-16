import type { APIClientConfig } from "./types";
export interface EnvironmentConfig {
    development: APIClientConfig;
    staging: APIClientConfig;
    production: APIClientConfig;
}
export declare const defaultConfig: EnvironmentConfig;
export declare function getConfig(environment?: keyof EnvironmentConfig): APIClientConfig;
export declare function createAuthenticatedConfig(baseConfig: APIClientConfig, token: string): APIClientConfig;
export declare function createConfigWithInterceptors(baseConfig: APIClientConfig, options: {
    onRequest?: (config: any) => any;
    onResponse?: (response: any) => any;
    onError?: (error: any) => void;
}): APIClientConfig;
