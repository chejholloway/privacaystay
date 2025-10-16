import { PropertyAPI } from "../property-api";
import { MobileAPIClient } from "../platforms/mobile-api-client";
import type { APIClientConfig } from "../types";

export class MobilePropertyService extends PropertyAPI {
  private mobileClient: MobileAPIClient;

  constructor(config: APIClientConfig) {
    super(config);
    this.mobileClient = new MobileAPIClient(config);
  }

  protected async executeRequest<T>(url: string, config: any): Promise<any> {
    return this.mobileClient["executeRequest"]<T>(url, config);
  }

  protected async getNetworkStatus(): Promise<any> {
    return this.mobileClient["getNetworkStatus"]();
  }

  protected createImageFormData(images: any[] | string[]): any {
    return this.mobileClient["createImageFormData"](images);
  }
}
