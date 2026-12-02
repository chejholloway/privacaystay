/**
 * Example usage of the Mobile API Client
 * This file demonstrates how to set up and use the mobile API client
 * in a React Native application
 */

import { MobileAPIClient } from "../platforms/mobile-api-client";
import {
  createMobileConfig,
  createAuthenticatedMobileConfig,
} from "../mobile-config";

// Example 1: Basic setup
export function createBasicMobileClient() {
  const config = createMobileConfig("development");
  return new MobileAPIClient(config);
}

// Example 2: Setup with authentication
export function createAuthenticatedMobileClient(token: string) {
  const baseConfig = createMobileConfig("production");
  const authConfig = createAuthenticatedMobileConfig(baseConfig, token);
  return new MobileAPIClient(authConfig);
}

// Example 3: Setup with custom configuration
export function createCustomMobileClient() {
  const config = createMobileConfig("development", {
    timeout: 30000,
    enableOfflineQueue: true,
    maxOfflineActions: 200,
    autoRetryOnNetworkRestore: true,
    onRequest: async (requestConfig) => {
      // Add custom request headers
      return {
        ...requestConfig,
        headers: {
          ...requestConfig.headers,
          "X-App-Version": "1.0.0",
          "X-Device-ID": "device-123",
        },
      };
    },
    onResponse: async (response) => {
      // Log successful responses
      console.log("API Response:", response.status);
      return response;
    },
    onError: async (error) => {
      // Custom error handling
      console.error("API Error:", error.message);

      // Send to crash reporting service
      // crashlytics().recordError(error);
    },
  });

  return new MobileAPIClient(config);
}

// Example 4: React Native hook for API client (requires React imports)
/*
import React, { useState, useEffect } from 'react';

export function useAPIClient() {
  const [client, setClient] = useState<MobileAPIClient | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const apiClient = createBasicMobileClient();
    
    // Set up network listener
    const unsubscribe = apiClient.addNetworkListener((online) => {
      setIsOnline(online);
    });

    setClient(apiClient);

    return () => {
      unsubscribe();
      apiClient.destroy();
    };
  }, []);

  return { client, isOnline };
}
*/

// Example 5: Authentication flow
export class MobileAuthService {
  private apiClient: MobileAPIClient;

  constructor() {
    this.apiClient = createBasicMobileClient();
  }

  async login(email: string, password: string) {
    try {
      const response = await this.apiClient.post<{
        token?: string;
        user?: any;
      }>("/auth/login", {
        email,
        password,
      });

      if (response.data && "token" in response.data && response.data.token) {
        // Store token securely
        await this.apiClient.setAuthToken(response.data.token);
      }

      return response.data;
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  }

  async logout() {
    try {
      await this.apiClient.post("/auth/logout");
    } catch (error) {
      console.warn("Logout request failed:", error);
    } finally {
      // Always clear local token
      await this.apiClient.clearAuthToken();
    }
  }

  async refreshToken() {
    try {
      const response = await this.apiClient.post<{ token?: string }>(
        "/auth/refresh"
      );

      if (response.data && "token" in response.data && response.data.token) {
        await this.apiClient.setAuthToken(response.data.token);
        return response.data.token;
      }

      throw new Error("No token in refresh response");
    } catch (error) {
      // Clear invalid token
      await this.apiClient.clearAuthToken();
      throw error;
    }
  }
}

// Example 6: Property search with offline support
export class MobilePropertyService {
  private apiClient: MobileAPIClient;

  constructor(apiClient: MobileAPIClient) {
    this.apiClient = apiClient;
  }

  async searchProperties(_params: {
    location?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    priceMin?: number;
    priceMax?: number;
  }) {
    try {
      const response = await this.apiClient.get<any[]>("/properties/search", {
        headers: {
          "X-Search-Context": "mobile",
        },
      });

      return response.data;
    } catch (error: any) {
      if (error.code === "NETWORK_OFFLINE") {
        // Handle offline scenario
        console.log("Search queued for when online");
        throw new Error("Search will be performed when connection is restored");
      }
      throw error;
    }
  }

  async favoriteProperty(propertyId: string) {
    try {
      const response = await this.apiClient.post<{ success: boolean }>(
        `/properties/${propertyId}/favorite`
      );
      return response.data;
    } catch (error: any) {
      if (error.code === "NETWORK_OFFLINE") {
        // This will be queued automatically
        console.log("Favorite action queued for when online");
        return { queued: true };
      }
      throw error;
    }
  }
}

// Example 7: Monitoring offline queue (requires React imports)
/*
export function useOfflineQueue(apiClient: MobileAPIClient) {
  const [queueStatus, setQueueStatus] = useState({
    queueLength: 0,
    isProcessing: false,
  });

  useEffect(() => {
    const updateStatus = () => {
      const status = apiClient.getOfflineQueueStatus();
      setQueueStatus(status);
    };

    // Update status periodically
    const interval = setInterval(updateStatus, 5000);
    updateStatus(); // Initial update

    return () => clearInterval(interval);
  }, [apiClient]);

  const clearQueue = async () => {
    await apiClient.clearOfflineQueue();
    setQueueStatus({ queueLength: 0, isProcessing: false });
  };

  return { queueStatus, clearQueue };
}
*/

// Note: This file is for documentation purposes and would need proper React imports
// import React, { useState, useEffect } from 'react';
