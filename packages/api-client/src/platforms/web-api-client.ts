import type {
  APIResponse,
  APIClientConfig,
  RequestConfig,
  NetworkStatus,
} from "../types";
import { BaseAPIClient, APIError } from "../base-api-client";

// Web-specific type declarations
declare const navigator: any;
declare const fetch: any;
declare const FormData: any;
declare const File: any;

export class WebAPIClient extends BaseAPIClient {
  constructor(config: APIClientConfig) {
    super(config);
  }

  /**
   * Execute HTTP request using fetch API
   */
  protected async executeRequest<T>(
    url: string,
    config: RequestConfig & { method?: string; body?: string }
  ): Promise<APIResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      config.timeout || 10000
    );

    try {
      const response = await fetch(url, {
        method: config.method || "GET",
        headers: config.headers,
        body: config.body,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        throw new APIError(
          data.code || "HTTP_ERROR",
          data.message || `HTTP ${response.status}`,
          response.status,
          data
        );
      }

      return {
        data,
        success: true,
        message: data.message,
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof APIError) {
        throw error;
      }

      if ((error as any).name === "AbortError") {
        throw new APIError("TIMEOUT_ERROR", "Request timeout", 408);
      }

      throw new APIError("NETWORK_ERROR", "Network request failed", 0, error);
    }
  }

  /**
   * Check network connectivity for web
   */
  protected async getNetworkStatus(): Promise<NetworkStatus> {
    return {
      isOnline: navigator.onLine,
      connectionType: this.getConnectionType(),
    };
  }

  /**
   * Get connection type from navigator
   */
  private getConnectionType(): "wifi" | "cellular" | "ethernet" | "unknown" {
    // @ts-ignore - navigator.connection is experimental
    const connection =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection;

    if (!connection) {
      return "unknown";
    }

    const type = connection.type || connection.effectiveType;

    if (type === "wifi") return "wifi";
    if (type === "cellular" || type.includes("g")) return "cellular";
    if (type === "ethernet") return "ethernet";

    return "unknown";
  }

  /**
   * Create form data for image uploads (web)
   */
  protected createImageFormData(images: any[] | string[]): any {
    const formData = new FormData();

    images.forEach((image, index) => {
      if (typeof image === "object" && image.constructor.name === "File") {
        formData.append(`image_${index}`, image);
      } else {
        // Handle base64 strings or URLs
        formData.append(`image_${index}`, image);
      }
    });

    return formData;
  }

  /**
   * Create form data for avatar upload (web)
   */
  protected createAvatarFormData(image: any | string): any {
    const formData = new FormData();

    if (typeof image === "object" && image.constructor.name === "File") {
      formData.append("avatar", image);
    } else {
      formData.append("avatar", image);
    }

    return formData;
  }
}
