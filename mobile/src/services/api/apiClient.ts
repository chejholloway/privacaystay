import { createAlova } from "alova";
import adapterFetch from "alova/fetch";
import ReactHook from "alova/react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const API_BASE_URL = Platform.select({
  ios: "http://localhost:3000",
  android: "http://10.0.2.2:3000",
  default: "http://localhost:3000",
});

// Create alova instance
export const alovaInstance = createAlova({
  baseURL: API_BASE_URL,
  statesHook: ReactHook,
  requestAdapter: adapterFetch(),
  timeout: 30000,

  // Global request interceptor
  beforeRequest: async (method) => {
    const token = await SecureStore.getItemAsync("accessToken");
    if (token) {
      method.config.headers = {
        ...method.config.headers,
        Authorization: `Bearer ${token}`,
      };
    }
    method.config.headers = {
      ...method.config.headers,
      "Content-Type": "application/json",
    };
  },

  // Global response interceptor
  responded: {
    onSuccess: async (response: Response) => {
      return response.json();
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: async (error: any) => {
      if (error.response?.status === 401) {
        // Handle token refresh or logout
        await SecureStore.deleteItemAsync("accessToken");
        await SecureStore.deleteItemAsync("refreshToken");
      }
      throw error;
    },
  },
});

// Helper class for backward compatibility
class ApiClient {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async get<T>(url: string, config?: { params?: Record<string, any> }) {
    const method = alovaInstance.Get<T>(url, config);
    const response = await method.send();
    return { data: response };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async post<T>(url: string, data?: any, config?: any) {
    const method = alovaInstance.Post<T>(url, data, config);
    const response = await method.send();
    return { data: response };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async put<T>(url: string, data?: any, config?: any) {
    const method = alovaInstance.Put<T>(url, data, config);
    const response = await method.send();
    return { data: response };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async patch<T>(url: string, data?: any, config?: any) {
    const method = alovaInstance.Patch<T>(url, data, config);
    const response = await method.send();
    return { data: response };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async delete<T>(url: string, config?: any) {
    const method = alovaInstance.Delete<T>(url, config);
    const response = await method.send();
    return { data: response };
  }
}

export const apiClient = new ApiClient();
