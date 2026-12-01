// Hook for host analytics data management

import { useState, useEffect, useCallback } from "react";
import {
  HostAnalyticsService,
  MockHostAnalyticsService,
  BookingStats,
  RevenueData,
  PropertyPerformance,
  GuestAnalytics,
  MarketInsights,
  AnalyticsPeriod,
  ANALYTICS_PERIODS,
} from "@/lib/host-analytics";
import { useToast } from "@/hooks/use-toast";

interface UseHostAnalyticsOptions {
  hostId: string;
  autoLoad?: boolean;
  useMockData?: boolean;
}

interface UseHostAnalyticsReturn {
  // Data
  bookingStats: BookingStats | null;
  revenueData: RevenueData[];
  propertyPerformance: PropertyPerformance[];
  guestAnalytics: GuestAnalytics | null;
  marketInsights: MarketInsights | null;

  // State
  loading: boolean;
  error: string | null;
  selectedPeriod: AnalyticsPeriod;
  selectedPropertyId: string | null;

  // Actions
  loadAnalytics: (
    period?: AnalyticsPeriod,
    propertyId?: string | null | undefined
  ) => Promise<void>;
  setPeriod: (period: AnalyticsPeriod) => void;
  setPropertyId: (propertyId: string | null) => void;
  refresh: () => Promise<void>;
  exportData: () => void;
}

// Check if we should use mock data
function shouldUseMockData(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("localhost")
  );
}

export function useHostAnalytics({
  hostId,
  autoLoad = true,
  useMockData = shouldUseMockData(),
}: UseHostAnalyticsOptions): UseHostAnalyticsReturn {
  const [bookingStats, setBookingStats] = useState<BookingStats | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueData[]>([]);
  const [propertyPerformance, setPropertyPerformance] = useState<
    PropertyPerformance[]
  >([]);
  const [guestAnalytics, setGuestAnalytics] = useState<GuestAnalytics | null>(
    null
  );
  const [marketInsights, setMarketInsights] = useState<MarketInsights | null>(
    null
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<AnalyticsPeriod>(
    ANALYTICS_PERIODS[1]
  ); // Last 30 days
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
    null
  );

  const { toast } = useToast();

  const loadAnalytics = useCallback(
    async (
      period: AnalyticsPeriod = selectedPeriod,
      propertyId: string | null | undefined = selectedPropertyId
    ) => {
      if (!hostId) return;

      setLoading(true);
      setError(null);

      try {
        if (useMockData) {
          // Use mock data for development
          const mockBookingStats =
            MockHostAnalyticsService.getMockBookingStats();
          const mockRevenueData =
            MockHostAnalyticsService.getMockRevenueData(30);
          const mockPropertyPerformance =
            MockHostAnalyticsService.getMockPropertyPerformance();
          const mockGuestAnalytics =
            MockHostAnalyticsService.getMockGuestAnalytics();
          const mockMarketInsights =
            MockHostAnalyticsService.getMockMarketInsights();

          // Simulate API delay
          await new Promise((resolve) => setTimeout(resolve, 1000));

          setBookingStats(mockBookingStats);
          setRevenueData(mockRevenueData);
          setPropertyPerformance(mockPropertyPerformance);
          setGuestAnalytics(mockGuestAnalytics);
          setMarketInsights(mockMarketInsights);
        } else {
          // Use real data
          const analyticsReport = await HostAnalyticsService.getAnalyticsReport(
            hostId,
            period,
            propertyId || undefined
          );

          setBookingStats(analyticsReport.bookingStats);
          setRevenueData(analyticsReport.revenueData);
          setPropertyPerformance(analyticsReport.propertyPerformance);
          setGuestAnalytics(analyticsReport.guestAnalytics);
          setMarketInsights(analyticsReport.marketInsights);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load analytics data";
        setError(errorMessage);
        console.error("Error loading analytics:", err);

        toast({
          variant: "destructive",
          title: "Analytics Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [hostId, selectedPeriod, selectedPropertyId, useMockData, toast]
  );

  const setPeriod = useCallback(
    (period: AnalyticsPeriod) => {
      setSelectedPeriod(period);
      loadAnalytics(period, selectedPropertyId);
    },
    [loadAnalytics, selectedPropertyId]
  );

  const setPropertyId = useCallback(
    (propertyId: string | null) => {
      setSelectedPropertyId(propertyId);
      loadAnalytics(selectedPeriod, propertyId);
    },
    [loadAnalytics, selectedPeriod]
  );

  const refresh = useCallback(() => {
    return loadAnalytics(selectedPeriod, selectedPropertyId);
  }, [loadAnalytics, selectedPeriod, selectedPropertyId]);

  const exportData = useCallback(() => {
    if (!bookingStats || !revenueData.length) {
      toast({
        variant: "destructive",
        title: "Export Error",
        description: "No data available to export",
      });
      return;
    }

    try {
      const exportData = {
        period: selectedPeriod.label,
        propertyId: selectedPropertyId,
        generatedAt: new Date().toISOString(),
        bookingStats,
        revenueData,
        propertyPerformance,
        guestAnalytics,
        marketInsights,
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `analytics-${selectedPeriod.label.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Analytics data has been exported successfully",
      });
    } catch (err) {
      console.error("Export error:", err);
      toast({
        variant: "destructive",
        title: "Export Error",
        description: "Failed to export analytics data",
      });
    }
  }, [
    bookingStats,
    revenueData,
    propertyPerformance,
    guestAnalytics,
    marketInsights,
    selectedPeriod,
    selectedPropertyId,
    toast,
  ]);

  // Auto-load data on mount
  useEffect(() => {
    if (autoLoad && hostId) {
      loadAnalytics();
    }
  }, [hostId, autoLoad]); // Only depend on hostId and autoLoad to avoid infinite loops

  return {
    // Data
    bookingStats,
    revenueData,
    propertyPerformance,
    guestAnalytics,
    marketInsights,

    // State
    loading,
    error,
    selectedPeriod,
    selectedPropertyId,

    // Actions
    loadAnalytics,
    setPeriod,
    setPropertyId,
    refresh,
    exportData,
  };
}

// Additional hook for real-time analytics updates
export function useRealTimeAnalytics(hostId: string, enabled: boolean = false) {
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [updateCount, setUpdateCount] = useState(0);

  useEffect(() => {
    if (!enabled || !hostId) return;

    // Set up real-time updates (would use WebSocket or Server-Sent Events in production)
    const interval = setInterval(() => {
      setLastUpdate(new Date());
      setUpdateCount((prev) => prev + 1);
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [enabled, hostId]);

  return {
    lastUpdate,
    updateCount,
    isRealTimeEnabled: enabled,
  };
}

// Hook for analytics comparisons
export function useAnalyticsComparison(hostId: string) {
  const [comparisonData, setComparisonData] = useState<{
    current: BookingStats | null;
    previous: BookingStats | null;
    percentageChanges: Record<string, number>;
  }>({ current: null, previous: null, percentageChanges: {} });

  const [loading, setLoading] = useState(false);

  const loadComparison = useCallback(
    async (currentPeriod: AnalyticsPeriod, previousPeriod: AnalyticsPeriod) => {
      setLoading(true);

      try {
        const [currentStats, previousStats] = await Promise.all([
          shouldUseMockData()
            ? MockHostAnalyticsService.getMockBookingStats()
            : HostAnalyticsService.getBookingStats(
                hostId,
                currentPeriod.startDate,
                currentPeriod.endDate
              ),
          shouldUseMockData()
            ? MockHostAnalyticsService.getMockBookingStats()
            : HostAnalyticsService.getBookingStats(
                hostId,
                previousPeriod.startDate,
                previousPeriod.endDate
              ),
        ]);

        // Calculate percentage changes
        const percentageChanges: Record<string, number> = {};

        Object.keys(currentStats).forEach((key) => {
          const currentValue = (
            currentStats as unknown as Record<string, unknown>
          )[key];
          const previousValue = (
            previousStats as unknown as Record<string, unknown>
          )[key];

          if (
            typeof currentValue === "number" &&
            typeof previousValue === "number" &&
            previousValue !== 0
          ) {
            percentageChanges[key] =
              ((currentValue - previousValue) / previousValue) * 100;
          }
        });

        setComparisonData({
          current: currentStats,
          previous: previousStats,
          percentageChanges,
        });
      } catch (error) {
        console.error("Error loading comparison data:", error);
      } finally {
        setLoading(false);
      }
    },
    [hostId]
  );

  return {
    comparisonData,
    loading,
    loadComparison,
  };
}
