import { PropertyAPI } from "../property-api";
import type { APIClientConfig } from "../types";
export declare class MobilePropertyService extends PropertyAPI {
    private mobileClient;
    constructor(config: APIClientConfig);
    protected executeRequest<T>(url: string, config: any): Promise<any>;
    protected getNetworkStatus(): Promise<any>;
    protected createImageFormData(images: any[] | string[]): any;
}
