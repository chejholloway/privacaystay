import { useState, useEffect, useCallback } from "react";
import { hostService } from "../services/hostService";
import {
  HostDashboardMetrics,
  RecentActivity,
  PendingAction,
  BookingRequest,
  HostProperty,
} from "../types/host";

export const useHostDashboard = () => {
  const [metrics, setMetrics] = useState<HostDashboardMetrics | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [metricsData, activityData, actionsData] = await Promise.all([
        hostService.getDashboardMetrics(),
        hostService.getRecentActivity(10),
        hostService.getPendingActions(),
      ]);

      setMetrics(metricsData);
      setRecentActivity(activityData);
      setPendingActions(actionsData);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Failed to load dashboard data:", err);
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  return {
    metrics,
    recentActivity,
    pendingActions,
    loading,
    error,
    refresh: loadDashboardData,
  };
};

export const useBookingRequests = (
  status?: "pending" | "accepted" | "declined"
) => {
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await hostService.getBookingRequests(status);
      setRequests(data);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Failed to load booking requests:", err);
      setError("Failed to load booking requests");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const acceptRequest = useCallback(
    async (requestId: string, message?: string) => {
      try {
        await hostService.acceptBookingRequest(requestId, message);
        await loadRequests();
        return true;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error("Failed to accept request:", err);
        return false;
      }
    },
    [loadRequests]
  );

  const declineRequest = useCallback(
    async (requestId: string, reason: string) => {
      try {
        await hostService.declineBookingRequest(requestId, reason);
        await loadRequests();
        return true;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error("Failed to decline request:", err);
        return false;
      }
    },
    [loadRequests]
  );

  return {
    requests,
    loading,
    error,
    refresh: loadRequests,
    acceptRequest,
    declineRequest,
  };
};

export const useHostProperties = () => {
  const [properties, setProperties] = useState<HostProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await hostService.getHostProperties();
      setProperties(data);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Failed to load properties:", err);
      setError("Failed to load properties");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const updatePropertyStatus = useCallback(
    async (propertyId: string, status: "active" | "inactive") => {
      try {
        await hostService.updatePropertyStatus(propertyId, status);
        await loadProperties();
        return true;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error("Failed to update property status:", err);
        return false;
      }
    },
    [loadProperties]
  );

  return {
    properties,
    loading,
    error,
    refresh: loadProperties,
    updatePropertyStatus,
  };
};
