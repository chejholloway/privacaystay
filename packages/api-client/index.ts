import {
  User,
  LoginCredentials,
  RegisterCredentials,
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

  private toQueryString(params: Record<string, unknown>): string {
    return new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)])
    ).toString();
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    // Add auth token if available
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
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
  async getProperties(filters?: Record<string, unknown>): Promise<unknown> {
    const queryParams = filters ? `?${this.toQueryString(filters)}` : "";
    return this.makeRequest(`/api/properties${queryParams}`);
  }

  async getProperty(id: string): Promise<unknown> {
    return this.makeRequest(`/api/properties/${id}`);
  }

  // Booking endpoints
  async getBookings(params?: Record<string, unknown>): Promise<unknown> {
    const queryParams = params ? `?${this.toQueryString(params)}` : "";
    return this.makeRequest(`/api/bookings${queryParams}`);
  }

  async getBooking(id: string): Promise<unknown> {
    return this.makeRequest(`/api/bookings/${id}`);
  }

  async createBooking(bookingData: Record<string, unknown>): Promise<unknown> {
    return this.makeRequest("/api/bookings", {
      method: "POST",
      body: JSON.stringify(bookingData),
    });
  }

  async cancelBooking(id: string, reason?: string): Promise<unknown> {
    return this.makeRequest(`/api/bookings/${id}/cancel`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  }

  async processPayment(
    bookingId: string,
    paymentData: Record<string, unknown>
  ): Promise<unknown> {
    return this.makeRequest(`/api/bookings/${bookingId}/payment`, {
      method: "POST",
      body: JSON.stringify(paymentData),
    });
  }

  async checkIn(
    bookingId: string,
    checkInData?: Record<string, unknown>
  ): Promise<unknown> {
    return this.makeRequest(`/api/bookings/${bookingId}/checkin`, {
      method: "POST",
      body: JSON.stringify(checkInData || {}),
    });
  }

  // Messaging endpoints
  async getMessages(
    conversationId: string,
    page?: number,
    limit?: number
  ): Promise<unknown> {
    const queryParams = new URLSearchParams();
    if (page) queryParams.set("page", page.toString());
    if (limit) queryParams.set("limit", limit.toString());

    return this.makeRequest(
      `/api/conversations/${conversationId}/messages?${queryParams.toString()}`
    );
  }

  async sendMessage(messageData: Record<string, unknown>): Promise<unknown> {
    return this.makeRequest("/api/messages", {
      method: "POST",
      body: JSON.stringify(messageData),
    });
  }

  async markMessagesAsRead(messageIds: string[]): Promise<unknown> {
    return this.makeRequest("/api/messages/mark-read", {
      method: "PATCH",
      body: JSON.stringify({ messageIds }),
    });
  }

  async getConversations(): Promise<unknown> {
    return this.makeRequest("/api/conversations");
  }
}
