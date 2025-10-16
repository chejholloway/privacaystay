import type { APIResponse, APIClientConfig, RequestConfig, NetworkStatus } from '../types';
import { BaseAPIClient } from '../base-api-client';
export declare class MobileAPIClient extends BaseAPIClient {
    constructor(config: APIClientConfig);
    /**
     * Execute HTTP request using fetch API (React Native compatible)
     */
    protected executeRequest<T>(url: string, config: RequestConfig & {
        method?: string;
        body?: string;
    }): Promise<APIResponse<T>>;
    /**
     * Check network connectivity for mobile (requires NetInfo)
     */
    protected getNetworkStatus(): Promise<NetworkStatus>;
    /**
     * Create form data for image uploads (mobile)
     */
    protected createImageFormData(images: any[] | string[]): any;
    /**
     * Create form data for avatar upload (mobile)
     */
    protected createAvatarFormData(image: any | string): any;
}
