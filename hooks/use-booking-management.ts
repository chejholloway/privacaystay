// React hook for booking management functionality

import { useState, useEffect, useCallback } from "react";
import {
  BookingManagementService,
  MockBookingManagementService,
  Booking,
  BookingModification,
  ModificationType,
  ModificationStatus,
} from "@/lib/booking-management";
import { useToast } from "@/hooks/use-toast";

interface UseBookingManagementOptions {
  userId: string;
  autoLoad?: boolean;
  useMockData?: boolean;
}

interface UseBookingManagementReturn {
  // Data
  bookings: Booking[];
  modifications: BookingModification[];

  // State
  loading: boolean;
  modifying: boolean;
  error: string | null;

  // Actions
  loadBookings: () => Promise<void>;
  loadModifications: (bookingId: string) => Promise<void>;
  requestModification: (
    bookingId: string,
    modificationType: ModificationType,
    requestedData: Record<string, unknown>,
    reason?: string
  ) => Promise<void>;
  respondToModification: (
    modificationId: string,
    approved: boolean,
    response?: string
  ) => Promise<void>;
  cancelBooking: (
    bookingId: string,
    reason: string,
    refundAmount?: number
  ) => Promise<void>;
  sendCheckInInstructions: (bookingId: string) => Promise<void>;
  processCheckOut: (bookingId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

// Check if we should use mock data
function shouldUseMockData(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("localhost")
  );
}

export function useBookingManagement({
  userId,
  autoLoad = true,
  useMockData = shouldUseMockData(),
}: UseBookingManagementOptions): UseBookingManagementReturn {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [modifications, setModifications] = useState<BookingModification[]>([]);
  const [loading, setLoading] = useState(false);
  const [modifying, setModifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { toast } = useToast();

  const loadBookings = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      if (useMockData) {
        // Use mock data for development
        await new Promise((resolve) => setTimeout(resolve, 500));
        const mockBookings =
          MockBookingManagementService.getMockBookings(userId);
        setBookings(mockBookings);
      } else {
        // Use real data - would implement actual API call
        // For now, using mock data
        const mockBookings =
          MockBookingManagementService.getMockBookings(userId);
        setBookings(mockBookings);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load bookings";
      setError(errorMessage);
      console.error("Error loading bookings:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, useMockData]);

  const loadModifications = useCallback(
    async (bookingId: string) => {
      if (!bookingId) return;

      try {
        if (useMockData) {
          // Use mock data for development
          const mockModifications =
            MockBookingManagementService.getMockModifications(bookingId);
          setModifications(mockModifications);
        } else {
          // Use real data
          const data =
            await BookingManagementService.getBookingModifications(bookingId);
          setModifications(data);
        }
      } catch (err) {
        console.error("Error loading modifications:", err);
      }
    },
    [useMockData]
  );

  const requestModification = useCallback(
    async (
      bookingId: string,
      modificationType: ModificationType,
      requestedData: Record<string, unknown>,
      reason?: string
    ) => {
      setModifying(true);

      try {
        if (!useMockData) {
          const modification =
            await BookingManagementService.requestModification(
              bookingId,
              userId,
              modificationType,
              requestedData,
              reason
            );

          // Add to modifications list
          setModifications((prev) => [modification, ...prev]);
        } else {
          // Mock modification request
          await new Promise((resolve) => setTimeout(resolve, 1000));

          const mockModification: BookingModification = {
            id: Date.now().toString(),
            bookingId,
            requestedBy: userId,
            modificationType,
            originalData: {},
            requestedData,
            priceAdjustment: 0,
            status: "pending",
            reason,
            createdAt: new Date().toISOString(),
          };

          setModifications((prev) => [mockModification, ...prev]);
        }

        toast({
          title: "Modification Requested",
          description: `Your ${modificationType.replace("_", " ")} request has been sent.`,
          duration: 5000,
        });
      } catch (err) {
        console.error("Error requesting modification:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to request modification",
        });
      } finally {
        setModifying(false);
      }
    },
    [userId, useMockData, toast]
  );

  const respondToModification = useCallback(
    async (modificationId: string, approved: boolean, response?: string) => {
      setModifying(true);

      try {
        if (!useMockData) {
          const updatedModification =
            await BookingManagementService.respondToModification(
              modificationId,
              userId,
              approved,
              response
            );

          // Update modifications list
          setModifications((prev) =>
            prev.map((mod) =>
              mod.id === modificationId ? updatedModification : mod
            )
          );
        } else {
          // Mock response
          await new Promise((resolve) => setTimeout(resolve, 500));

          setModifications((prev) =>
            prev.map((mod) =>
              mod.id === modificationId
                ? {
                    ...mod,
                    status: approved ? "approved" : "declined",
                    hostResponse: response,
                  }
                : mod
            )
          );
        }

        toast({
          title: `Modification ${approved ? "Approved" : "Declined"}`,
          description: `The modification request has been ${approved ? "approved" : "declined"}.`,
          duration: 5000,
        });
      } catch (err) {
        console.error("Error responding to modification:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to respond to modification",
        });
      } finally {
        setModifying(false);
      }
    },
    [userId, useMockData, toast]
  );

  const cancelBooking = useCallback(
    async (bookingId: string, reason: string, refundAmount?: number) => {
      setModifying(true);

      try {
        if (!useMockData) {
          const cancelledBooking = await BookingManagementService.cancelBooking(
            bookingId,
            userId,
            reason,
            refundAmount
          );

          // Update bookings list
          setBookings((prev) =>
            prev.map((booking) =>
              booking.id === bookingId ? cancelledBooking : booking
            )
          );
        } else {
          // Mock cancellation
          await new Promise((resolve) => setTimeout(resolve, 1000));

          setBookings((prev) =>
            prev.map((booking) =>
              booking.id === bookingId
                ? {
                    ...booking,
                    status: "cancelled",
                    paymentStatus: "partially_refunded",
                  }
                : booking
            )
          );
        }

        toast({
          title: "Booking Cancelled",
          description: "The booking has been cancelled successfully.",
          duration: 5000,
        });
      } catch (err) {
        console.error("Error cancelling booking:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to cancel booking",
        });
      } finally {
        setModifying(false);
      }
    },
    [userId, useMockData, toast]
  );

  const sendCheckInInstructions = useCallback(
    async (bookingId: string) => {
      try {
        if (!useMockData) {
          await BookingManagementService.sendCheckInInstructions(bookingId);
        }

        toast({
          title: "Check-in Instructions Sent",
          description: "Guest has been sent detailed check-in instructions.",
          duration: 5000,
        });
      } catch (err) {
        console.error("Error sending check-in instructions:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to send check-in instructions",
        });
      }
    },
    [useMockData, toast]
  );

  const processCheckOut = useCallback(
    async (bookingId: string) => {
      try {
        if (!useMockData) {
          await BookingManagementService.processCheckOut(bookingId);
        }

        // Update booking status locally
        setBookings((prev) =>
          prev.map((booking) =>
            booking.id === bookingId
              ? { ...booking, status: "checked_out" }
              : booking
          )
        );

        toast({
          title: "Check-out Processed",
          description: "Guest has been checked out and review request sent.",
          duration: 5000,
        });
      } catch (err) {
        console.error("Error processing check-out:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to process check-out",
        });
      }
    },
    [useMockData, toast]
  );

  const refresh = useCallback(() => {
    return loadBookings();
  }, [loadBookings]);

  // Auto-load data on mount
  useEffect(() => {
    if (autoLoad && userId) {
      loadBookings();
    }
  }, [userId, autoLoad, loadBookings]);

  return {
    // Data
    bookings,
    modifications,

    // State
    loading,
    modifying,
    error,

    // Actions
    loadBookings,
    loadModifications,
    requestModification,
    respondToModification,
    cancelBooking,
    sendCheckInInstructions,
    processCheckOut,
    refresh,
  };
}
