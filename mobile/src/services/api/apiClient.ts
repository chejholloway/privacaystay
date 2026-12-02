import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const API_BASE_URL = Platform.select({
  ios: "http://localhost:3000",
  android: "http://10.0.2.2:3000",
  default: "http://localhost:3000",
});

interface RequestOptions {
  params?: Record<string, any>;
  data?: any;
  headers?: Record<string, string>;
}

// Lightweight API client (previously backed by alova, which is not installed)
class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL ?? "http://localhost:3000") {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    method: string,
    url: string,
    options: RequestOptions = {}
  ): Promise<{ data: T }> {
    const token = await SecureStore.getItemAsync("accessToken");

    const headers: Record<string, string> = {
      ...options.headers,
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // Don't force a JSON content type for multipart bodies
    const isFormData =
      typeof FormData !== "undefined" && options.data instanceof FormData;
    if (isFormData) {
      // Let fetch set the multipart boundary itself
      delete headers["Content-Type"];
    } else if (!headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    let fullUrl = `${this.baseUrl}${url}`;
    if (options.params) {
      const queryString = new URLSearchParams(
        Object.entries(options.params).map(([key, value]) => [
          key,
          String(value),
        ])
      ).toString();
      if (queryString) {
        fullUrl += `${url.includes("?") ? "&" : "?"}${queryString}`;
      }
    }

    const hasBody = options.data !== undefined && method !== "GET";
    const response = await fetch(fullUrl, {
      method,
      headers,
      body: hasBody
        ? isFormData
          ? options.data
          : JSON.stringify(options.data)
        : undefined,
    });

    // Handle token expiration
    if (response.status === 401) {
      await SecureStore.deleteItemAsync("accessToken");
      await SecureStore.deleteItemAsync("refreshToken");
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message || `HTTP ${response.status}: ${response.statusText}`
      );
    }

    return { data };
  }

  async get<T>(url: string, config?: { params?: Record<string, any> }) {
    return this.request<T>("GET", url, { params: config?.params });
  }

  async post<T>(url: string, data?: any, config?: any) {
    return this.request<T>("POST", url, {
      data,
      headers: config?.headers,
      params: config?.params,
    });
  }

  async put<T>(url: string, data?: any, config?: any) {
    return this.request<T>("PUT", url, {
      data,
      headers: config?.headers,
      params: config?.params,
    });
  }

  async patch<T>(url: string, data?: any, config?: any) {
    return this.request<T>("PATCH", url, {
      data,
      headers: config?.headers,
      params: config?.params,
    });
  }

  async delete<T>(url: string, config?: any) {
    return this.request<T>("DELETE", url, {
      data: config?.data,
      headers: config?.headers,
      params: config?.params,
    });
  }
}

export const apiClient = new ApiClient();
