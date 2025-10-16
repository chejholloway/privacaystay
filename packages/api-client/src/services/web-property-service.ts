import { PropertyAPI } from "../property-api";
import { WebAPIClient } from "../platforms/web-api-client";
import type { APIClientConfig } from "../types";

export class WebPropertyService extends PropertyAPI {
  private webClient: WebAPIClient;

  constructor(config: APIClientConfig) {
    super(config);
    this.webClient = new WebAPIClient(config);
  }

  protected async executeRequest<T>(url: string, config: any): Promise<any> {
    return this.webClient["executeRequest"]<T>(url, config);
  }

  protected async getNetworkStatus(): Promise<any> {
    return this.webClient["getNetworkStatus"]();
  }

  protected createImageFormData(images: any[] | string[]): any {
    return this.webClient["createImageFormData"](images);
  }
}
