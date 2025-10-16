// Hook for availability management

import { useState, useEffect, useCallback } from "react";
import {
  AvailabilityManagementService,
  AvailabilityRecord,
  AvailabilityStats,
} from "@/lib/availability-management";
import {
  MockAvailabilityService,
  shouldUseMockData,
} from "@/lib/mock-availability";
import { useToast } from "@/hooks/use-toast";
import { addMonths, startOfMonth, endOfMonth } from "date-fns";

interface UseAvailabilityManagementOptions {
  propertyId?: string;
  autoLoad?: boolean;
  monthsToLoad?: number;
}

interface UseAvailabilityManagementReturn {
  availability: AvailabilityRecord[];
  stats: AvailabilityStats | null;
  upcomingBookings: unknown[];
  loading: boolean;
  error: string | null;

  // Actions
  updateSingleDate: (
    date: Date,
    isAvailable: boolean,
    priceOverride?: number | null,
    minimumStay?: number
  ) => Promise<void>;

  bulkUpdateDates: (
    startDate: Date,
    endDate: Date,
    isAvailable: boolean,
    priceOverride?: number | null,
    minimumStay?: number
  ) => Promise<void>;

  blockDates: (startDate: Date, endDate: Date) => Promise<void>;
  unblockDates: (startDate: Date, endDate: Date) => Promise<void>;
  setCustomPricing: (
    startDate: Date,
    endDate: Date,
    price: number,
    minimumStay?: number
  ) => Promise<void>;
  clearCustomPricing: (startDate: Date, endDate: Date) => Promise<void>;

  // Data loading
  loadAvailability: (startDate?: Date, endDate?: Date) => Promise<void>;
  loadStats: (startDate?: Date, endDate?: Date) => Promise<void>;
  loadUpcomingBookings: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useAvailabilityManagement({
  propertyId,
  autoLoad = true,
  monthsToLoad = 3,
}: UseAvailabilityManagementOptions = {}): UseAvailabilityManagementReturn {
  const [availability, setAvailability] = useState<AvailabilityRecord[]>([]);
  const [stats, setStats] = useState<AvailabilityStats | null>(null);
  const [upcomingBookings, setUpcomingBookings] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Calculate default date range
  const getDefaultDateRange = useCallback(() => {
    const start = startOfMonth(new Date());
    const end = endOfMonth(addMonths(start, monthsToLoad - 1));
    return { start, end };
  }, [monthsToLoad]);

  // Load availability data
  const loadAvailability = useCallback(
    async (startDate?: Date, endDate?: Date) => {
      if (!propertyId) return;

      const { start, end } =
        startDate && endDate
          ? { start: startDate, end: endDate }
          : getDefaultDateRange();

      try {
        setLoading(true);
        setError(null);

        const data = await AvailabilityManagementService.getAvailability(
          propertyId,
          start,
          end
        );

        setAvailability(data);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load availability";
        setError(errorMessage);
        console.error("Error loading availability:", err);
      } finally {
        setLoading(false);
      }
    },
    [propertyId, getDefaultDateRange]
  );

  // Load statistics
  const loadStats = useCallback(
    async (startDate?: Date, endDate?: Date) => {
      if (!propertyId) return;

      const { start, end } =
        startDate && endDate
          ? { start: startDate, end: endDate }
          : getDefaultDateRange();

      try {
        let statsData: AvailabilityStats;

        if (shouldUseMockData()) {
          statsData = MockAvailabilityService.getMockStats(
            propertyId
          ) as AvailabilityStats;
        } else {
          statsData = await AvailabilityManagementService.getAvailabilityStats(
            propertyId,
            start,
            end
          );
        }

        setStats(statsData);
      } catch (err) {
        console.error("Error loading stats:", err);
      }
    },
    [propertyId, getDefaultDateRange]
  );

  // Load upcoming bookings
  const loadUpcomingBookings = useCallback(async () => {
    if (!propertyId) return;

    try {
      let bookings: unknown[];

      if (shouldUseMockData()) {
        const mockBookings =
          MockAvailabilityService.getMockBookings(propertyId);
        bookings = mockBookings.map((booking) => ({
          id: booking.id,
          check_in: booking.checkIn,
          check_out: booking.checkOut,
          guests: booking.guests,
          status: booking.status,
          total_price: booking.totalPrice,
          guest: {
            full_name: booking.guestName,
          },
        }));
      } else {
        bookings =
          await AvailabilityManagementService.getUpcomingBookings(propertyId);
      }

      setUpcomingBookings(bookings);
    } catch (err) {
      console.error("Error loading upcoming bookings:", err);
    }
  }, [propertyId]);

  // Update single date
  const updateSingleDate = useCallback(
    async (
      date: Date,
      isAvailable: boolean,
      priceOverride?: number | null,
      minimumStay: number = 1
    ) => {
      if (!propertyId) return;

      try {
        setLoading(true);

        await AvailabilityManagementService.updateSingleDate(
          propertyId,
          date,
          isAvailable,
          priceOverride,
          minimumStay
        );

        toast({
          title: "Success",
          description: "Availability updated successfully",
        });

        // Refresh data
        await Promise.all([loadAvailability(), loadStats()]);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to update availability";
        setError(errorMessage);

        toast({
          variant: "destructive",
          title: "Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [propertyId, loadAvailability, loadStats, toast]
  );

  // Bulk update dates
  const bulkUpdateDates = useCallback(
    async (
      startDate: Date,
      endDate: Date,
      isAvailable: boolean,
      priceOverride?: number | null,
      minimumStay: number = 1
    ) => {
      if (!propertyId) return;

      try {
        setLoading(true);

        await AvailabilityManagementService.bulkUpdateAvailability({
          property_id: propertyId,
          start_date: startDate,
          end_date: endDate,
          is_available: isAvailable,
          price_override: priceOverride,
          minimum_stay: minimumStay,
        });

        toast({
          title: "Success",
          description: "Bulk availability update completed",
        });

        // Refresh data
        await Promise.all([loadAvailability(), loadStats()]);
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to bulk update availability";
        setError(errorMessage);

        toast({
          variant: "destructive",
          title: "Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [propertyId, loadAvailability, loadStats, toast]
  );

  // Block dates
  const blockDates = useCallback(
    async (startDate: Date, endDate: Date) => {
      if (!propertyId) return;

      try {
        setLoading(true);

        await AvailabilityManagementService.blockDates(
          propertyId,
          startDate,
          endDate
        );

        toast({
          title: "Success",
          description: "Dates blocked successfully",
        });

        // Refresh data
        await Promise.all([loadAvailability(), loadStats()]);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to block dates";
        setError(errorMessage);

        toast({
          variant: "destructive",
          title: "Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [propertyId, loadAvailability, loadStats, toast]
  );

  // Unblock dates
  const unblockDates = useCallback(
    async (startDate: Date, endDate: Date) => {
      if (!propertyId) return;

      try {
        setLoading(true);

        await AvailabilityManagementService.unblockDates(
          propertyId,
          startDate,
          endDate
        );

        toast({
          title: "Success",
          description: "Dates unblocked successfully",
        });

        // Refresh data
        await Promise.all([loadAvailability(), loadStats()]);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to unblock dates";
        setError(errorMessage);

        toast({
          variant: "destructive",
          title: "Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [propertyId, loadAvailability, loadStats, toast]
  );

  // Set custom pricing
  const setCustomPricing = useCallback(
    async (
      startDate: Date,
      endDate: Date,
      price: number,
      minimumStay: number = 1
    ) => {
      if (!propertyId) return;

      try {
        setLoading(true);

        await AvailabilityManagementService.setCustomPricing(
          propertyId,
          startDate,
          endDate,
          price,
          minimumStay
        );

        toast({
          title: "Success",
          description: "Custom pricing set successfully",
        });

        // Refresh data
        await Promise.all([loadAvailability(), loadStats()]);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to set custom pricing";
        setError(errorMessage);

        toast({
          variant: "destructive",
          title: "Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [propertyId, loadAvailability, loadStats, toast]
  );

  // Clear custom pricing
  const clearCustomPricing = useCallback(
    async (startDate: Date, endDate: Date) => {
      if (!propertyId) return;

      try {
        setLoading(true);

        await AvailabilityManagementService.clearCustomPricing(
          propertyId,
          startDate,
          endDate
        );

        toast({
          title: "Success",
          description: "Custom pricing cleared successfully",
        });

        // Refresh data
        await Promise.all([loadAvailability(), loadStats()]);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to clear custom pricing";
        setError(errorMessage);

        toast({
          variant: "destructive",
          title: "Error",
          description: errorMessage,
        });
      } finally {
        setLoading(false);
      }
    },
    [propertyId, loadAvailability, loadStats, toast]
  );

  // Refresh all data
  const refresh = useCallback(async () => {
    await Promise.all([
      loadAvailability(),
      loadStats(),
      loadUpcomingBookings(),
    ]);
  }, [loadAvailability, loadStats, loadUpcomingBookings]);

  // Auto-load data when propertyId changes
  useEffect(() => {
    if (autoLoad && propertyId) {
      refresh();
    }
  }, [propertyId, autoLoad, refresh]);

  return {
    availability,
    stats,
    upcomingBookings,
    loading,
    error,

    // Actions
    updateSingleDate,
    bulkUpdateDates,
    blockDates,
    unblockDates,
    setCustomPricing,
    clearCustomPricing,

    // Data loading
    loadAvailability,
    loadStats,
    loadUpcomingBookings,
    refresh,
  };
}
