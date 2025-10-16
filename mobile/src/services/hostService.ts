import { apiClient } from "./api/apiClient";
import {
  HostDashboardMetrics,
  BookingRequest,
  RecentActivity,
  PendingAction,
  HostProperty,
  PropertyAvailability,
  ResponseTemplate,
  CalendarEvent,
} from "../types/host";
import { ApiResponse, PaginatedResponse } from "../types";

class HostService {
  // Dashboard metrics
  async getDashboardMetrics(): Promise<HostDashboardMetrics> {
    const response = await apiClient.get<ApiResponse<HostDashboardMetrics>>(
      "/api/host/dashboard/metrics"
    );
    return response.data.data;
  }

  async getRecentActivity(limit: number = 10): Promise<RecentActivity[]> {
    const response = await apiClient.get<ApiResponse<RecentActivity[]>>(
      "/api/host/dashboard/activity",
      { params: { limit } }
    );
    return response.data.data;
  }

  async getPendingActions(): Promise<PendingAction[]> {
    const response = await apiClient.get<ApiResponse<PendingAction[]>>(
      "/api/host/dashboard/pending-actions"
    );
    return response.data.data;
  }

  // Booking requests
  async getBookingRequests(
    status?: "pending" | "accepted" | "declined"
  ): Promise<BookingRequest[]> {
    const response = await apiClient.get<ApiResponse<BookingRequest[]>>(
      "/api/host/booking-requests",
      { params: { status } }
    );
    return response.data.data;
  }

  async getBookingRequestDetails(requestId: string): Promise<BookingRequest> {
    const response = await apiClient.get<ApiResponse<BookingRequest>>(
      `/api/host/booking-requests/${requestId}`
    );
    return response.data.data;
  }

  async acceptBookingRequest(
    requestId: string,
    message?: string
  ): Promise<BookingRequest> {
    const response = await apiClient.post<ApiResponse<BookingRequest>>(
      `/api/host/booking-requests/${requestId}/accept`,
      { message }
    );
    return response.data.data;
  }

  async declineBookingRequest(
    requestId: string,
    reason: string
  ): Promise<BookingRequest> {
    const response = await apiClient.post<ApiResponse<BookingRequest>>(
      `/api/host/booking-requests/${requestId}/decline`,
      { reason }
    );
    return response.data.data;
  }

  // Property management
  async getHostProperties(): Promise<HostProperty[]> {
    const response = await apiClient.get<ApiResponse<HostProperty[]>>(
      "/api/host/properties"
    );
    return response.data.data;
  }

  async getPropertyDetails(propertyId: string): Promise<HostProperty> {
    const response = await apiClient.get<ApiResponse<HostProperty>>(
      `/api/host/properties/${propertyId}`
    );
    return response.data.data;
  }

  async updateProperty(
    propertyId: string,
    data: Partial<HostProperty>
  ): Promise<HostProperty> {
    const response = await apiClient.put<ApiResponse<HostProperty>>(
      `/api/host/properties/${propertyId}`,
      data
    );
    return response.data.data;
  }

  async updatePropertyStatus(
    propertyId: string,
    status: "active" | "inactive"
  ): Promise<HostProperty> {
    const response = await apiClient.patch<ApiResponse<HostProperty>>(
      `/api/host/properties/${propertyId}/status`,
      { status }
    );
    return response.data.data;
  }

  // Calendar and availability
  async getPropertyAvailability(
    propertyId: string,
    startDate: string,
    endDate: string
  ): Promise<PropertyAvailability[]> {
    const response = await apiClient.get<ApiResponse<PropertyAvailability[]>>(
      `/api/host/properties/${propertyId}/availability`,
      { params: { startDate, endDate } }
    );
    return response.data.data;
  }

  async updateAvailability(
    propertyId: string,
    dates: { date: string; available: boolean; price?: number }[]
  ): Promise<void> {
    await apiClient.post(`/api/host/properties/${propertyId}/availability`, {
      dates,
    });
  }

  async getCalendarEvents(
    propertyId: string,
    startDate: string,
    endDate: string
  ): Promise<CalendarEvent[]> {
    const response = await apiClient.get<ApiResponse<CalendarEvent[]>>(
      `/api/host/properties/${propertyId}/calendar`,
      { params: { startDate, endDate } }
    );
    return response.data.data;
  }

  // Response templates
  async getResponseTemplates(): Promise<ResponseTemplate[]> {
    const response = await apiClient.get<ApiResponse<ResponseTemplate[]>>(
      "/api/host/response-templates"
    );
    return response.data.data;
  }

  async createResponseTemplate(
    template: Omit<ResponseTemplate, "id" | "createdAt">
  ): Promise<ResponseTemplate> {
    const response = await apiClient.post<ApiResponse<ResponseTemplate>>(
      "/api/host/response-templates",
      template
    );
    return response.data.data;
  }

  // Photo management
  async uploadPropertyPhoto(
    propertyId: string,
    photo: {
      uri: string;
      type: string;
      name: string;
    }
  ): Promise<{ url: string }> {
    const formData = new FormData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    formData.append("photo", photo as any);

    const response = await apiClient.post<ApiResponse<{ url: string }>>(
      `/api/host/properties/${propertyId}/photos`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data.data;
  }

  async deletePropertyPhoto(
    propertyId: string,
    photoUrl: string
  ): Promise<void> {
    await apiClient.delete(`/api/host/properties/${propertyId}/photos`, {
      data: { photoUrl },
    });
  }

  async reorderPropertyPhotos(
    propertyId: string,
    photoUrls: string[]
  ): Promise<void> {
    await apiClient.put(`/api/host/properties/${propertyId}/photos/order`, {
      photoUrls,
    });
  }
}

export const hostService = new HostService();
