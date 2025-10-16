import type {
  APIResponse,
  APIClientConfig,
  RequestConfig,
  NetworkStatus,
} from "../types";
import { BaseAPIClient, APIError } from "../base-api-client";

// Mobile-specific type declarations
declare const fetch: any;
declare const FormData: any;

export class MobileAPIClient extends BaseAPIClient {
  constructor(config: APIClientConfig) {
    super(config);
  }

  /**
   * Execute HTTP request using fetch API (React Native compatible)
   */
  protected async executeRequest<T>(
    url: string,
    config: RequestConfig & { method?: string; body?: string }
  ): Promise<APIResponse<T>> {
    try {
      const response = await fetch(url, {
        method: config.method || "GET",
        headers: config.headers,
        body: config.body,
      });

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
      if (error instanceof APIError) {
        throw error;
      }

      throw new APIError("NETWORK_ERROR", "Network request failed", 0, error);
    }
  }

  /**
   * Check network connectivity for mobile (requires NetInfo)
   */
  protected async getNetworkStatus(): Promise<NetworkStatus> {
    // This would use @react-native-async-storage/async-storage or similar
    // For now, return a default implementation
    return {
      isOnline: true, // Would be determined by NetInfo
      connectionType: "unknown",
    };
  }

  /**
   * Create form data for image uploads (mobile)
   */
  protected createImageFormData(images: any[] | string[]): any {
    // For React Native, this would create FormData with file URIs
    const formData = new FormData();

    images.forEach((image, index) => {
      if (typeof image === "string") {
        // Handle file URI or base64
        formData.append(`image_${index}`, {
          uri: image,
          type: "image/jpeg",
          name: `image_${index}.jpg`,
        } as any);
      } else {
        formData.append(`image_${index}`, image);
      }
    });

    return formData;
  }

  /**
   * Create form data for avatar upload (mobile)
   */
  protected createAvatarFormData(image: any | string): any {
    const formData = new FormData();

    if (typeof image === "string") {
      formData.append("avatar", {
        uri: image,
        type: "image/jpeg",
        name: "avatar.jpg",
      } as any);
    } else {
      formData.append("avatar", image);
    }

    return formData;
  }
}
