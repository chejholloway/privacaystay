import {
  User,
  LoginCredentials,
  RegisterCredentials,
  AuthTokens,
} from "@vacation-rental/shared-types";

export interface ApiClientConfig {
  baseUrl: string;
  getAuthToken?: () => Promise<string | null>;
  onTokenExpired?: () => void;
}

export class ApiClient {
  private baseUrl: string;
  private getAuthToken?: () => Promise<string | null>;
  private onTokenExpired?: () => void;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl;
    this.getAuthToken = config.getAuthToken;
    this.onTokenExpired = config.onTokenExpired;
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    // Add auth token if available
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (this.getAuthToken) {
      const token = await this.getAuthToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Handle token expiration
    if (response.status === 401 && this.onTokenExpired) {
      this.onTokenExpired();
      throw new Error("Authentication token expired");
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `HTTP ${response.status}: ${response.statusText}`
      );
    }

    return response.json();
  }

  // Authentication endpoints
  async login(
    credentials: LoginCredentials
  ): Promise<{ user: User; session: any }> {
    return this.makeRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  }

  async register(
    credentials: RegisterCredentials
  ): Promise<{ user: User; session: any }> {
    return this.makeRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  }

  async refreshToken(refreshToken: string): Promise<{ session: any }> {
    return this.makeRequest("/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  async logout(): Promise<void> {
    return this.makeRequest("/api/auth/logout", {
      method: "POST",
    });
  }

  async getCurrentUser(): Promise<User> {
    return this.makeRequest("/api/auth/me");
  }

  // Property endpoints (to be implemented later)
  async getProperties(filters?: any): Promise<any> {
    const queryParams = filters
      ? `?${new URLSearchParams(filters).toString()}`
      : "";
    return this.makeRequest(`/api/properties${queryParams}`);
  }

  async getProperty(id: string): Promise<any> {
    return this.makeRequest(`/api/properties/${id}`);
  }

  // Booking endpoints (to be implemented later)
  async getBookings(): Promise<any> {
    return this.makeRequest("/api/bookings");
  }

  async createBooking(bookingData: any): Promise<any> {
    return this.makeRequest("/api/bookings", {
      method: "POST",
      body: JSON.stringify(bookingData),
    });
  }
}
