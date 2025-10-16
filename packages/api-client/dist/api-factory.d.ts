import type { APIClientConfig } from "./types";
export type Platform = "web" | "mobile";
export interface APIServices {
    property: any;
}
export declare class APIFactory {
    private static instance;
    private platform;
    private config;
    private constructor();
    static initialize(platform: Platform, config: APIClientConfig): APIFactory;
    static getInstance(): APIFactory;
    createServices(): APIServices;
    updateConfig(config: Partial<APIClientConfig>): void;
    getPlatform(): Platform;
}
export declare function createAPIServices(platform: Platform, config: APIClientConfig): APIServices;
