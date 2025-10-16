import type { APIResponse, APIClientConfig, RequestConfig, NetworkStatus } from "../types";
import { BaseAPIClient } from "../base-api-client";
export declare class WebAPIClient extends BaseAPIClient {
    constructor(config: APIClientConfig);
    /**
     * Execute HTTP request using fetch API
     */
    protected executeRequest<T>(url: string, config: RequestConfig & {
        method?: string;
        body?: string;
    }): Promise<APIResponse<T>>;
    /**
     * Check network connectivity for web
     */
    protected getNetworkStatus(): Promise<NetworkStatus>;
    /**
     * Get connection type from navigator
     */
    private getConnectionType;
    /**
     * Create form data for image uploads (web)
     */
    protected createImageFormData(images: any[] | string[]): any;
    /**
     * Create form data for avatar upload (web)
     */
    protected createAvatarFormData(image: any | string): any;
}
