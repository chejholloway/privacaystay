// Real-time availability hook

import { useState, useEffect, useCallback, useRef } from "react";
import {
  AvailabilityService,
  AvailabilityCheck,
  DateSuggestion,
} from "@/lib/availability-service";
import { AvailabilityResponse } from "@/types/search";
import { debounce } from "@/lib/search-utils";

interface UseAvailabilityOptions {
  propertyId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  autoCheck?: boolean;
  debounceMs?: number;
}

interface UseAvailabilityReturn {
  availability: AvailabilityResponse | null;
  loading: boolean;
  error: string | null;
  suggestions: DateSuggestion[];
  loadingSuggestions: boolean;
  checkAvailability: (params?: Partial<AvailabilityCheck>) => Promise<void>;
  getSuggestions: (flexibleDays?: number) => Promise<void>;
  clearError: () => void;
  refresh: () => Promise<void>;
}

export function useAvailability({
  propertyId,
  checkIn,
  checkOut,
  guests = 1,
  autoCheck = true,
  debounceMs = 500,
}: UseAvailabilityOptions = {}): UseAvailabilityReturn {
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<DateSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastCheckRef = useRef<string>("");

  // Debounced availability check
  const debouncedCheck = useCallback(
    debounce(async (params: AvailabilityCheck) => {
      await performAvailabilityCheck(params);
    }, debounceMs),
    [debounceMs]
  );

  // Perform the actual availability check
  const performAvailabilityCheck = async (params: AvailabilityCheck) => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    // Create unique key for this check to prevent duplicate requests
    const checkKey = `${params.propertyId}-${params.checkIn}-${params.checkOut}-${params.guests}`;
    if (checkKey === lastCheckRef.current && availability) {
      return; // Skip if same parameters and we already have results
    }

    setLoading(true);
    setError(null);
    lastCheckRef.current = checkKey;

    try {
      const result = await AvailabilityService.checkAvailability(params);

      // Check if request was aborted
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      setAvailability(result);

      // Auto-generate suggestions if not available
      if (!result.available && params.checkIn && params.checkOut) {
        getSuggestions(3);
      }
    } catch (err) {
      if (abortControllerRef.current?.signal.aborted) {
        return; // Ignore aborted requests
      }

      const errorMessage =
        err instanceof Error ? err.message : "Availability check failed";
      setError(errorMessage);
      setAvailability(null);
    } finally {
      if (!abortControllerRef.current?.signal.aborted) {
        setLoading(false);
      }
    }
  };

  // Manual availability check
  const checkAvailability = useCallback(
    async (params: Partial<AvailabilityCheck> = {}) => {
      const checkParams = {
        propertyId: params.propertyId || propertyId,
        checkIn: params.checkIn || checkIn,
        checkOut: params.checkOut || checkOut,
        guests: params.guests || guests,
      };

      if (
        !checkParams.propertyId ||
        !checkParams.checkIn ||
        !checkParams.checkOut
      ) {
        setError("Missing required parameters for availability check");
        return;
      }

      await performAvailabilityCheck(checkParams as AvailabilityCheck);
    },
    [propertyId, checkIn, checkOut, guests]
  );

  // Get date suggestions
  const getSuggestions = useCallback(
    async (flexibleDays: number = 3) => {
      if (!propertyId || !checkIn || !checkOut) {
        return;
      }

      setLoadingSuggestions(true);
      try {
        const dateSuggestions = await AvailabilityService.getDateSuggestions(
          propertyId,
          checkIn,
          checkOut,
          guests,
          flexibleDays
        );
        setSuggestions(dateSuggestions);
      } catch (err) {
        console.error("Error getting date suggestions:", err);
      } finally {
        setLoadingSuggestions(false);
      }
    },
    [propertyId, checkIn, checkOut, guests]
  );

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Refresh current availability
  const refresh = useCallback(async () => {
    if (propertyId && checkIn && checkOut) {
      await checkAvailability();
    }
  }, [propertyId, checkIn, checkOut, checkAvailability]);

  // Auto-check availability when parameters change
  useEffect(() => {
    if (autoCheck && propertyId && checkIn && checkOut) {
      debouncedCheck({
        propertyId,
        checkIn,
        checkOut,
        guests,
      });
    }

    // Cleanup function
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [propertyId, checkIn, checkOut, guests, autoCheck, debouncedCheck]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    availability,
    loading,
    error,
    suggestions,
    loadingSuggestions,
    checkAvailability,
    getSuggestions,
    clearError,
    refresh,
  };
}

// Hook for checking multiple properties availability
export function useBulkAvailability(
  propertyIds: string[],
  checkIn?: string,
  checkOut?: string,
  guests: number = 1
) {
  const [availabilityMap, setAvailabilityMap] = useState<
    Record<string, boolean>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkBulkAvailability = useCallback(async () => {
    if (!checkIn || !checkOut || propertyIds.length === 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const results = await AvailabilityService.checkMultipleProperties(
        propertyIds,
        checkIn,
        checkOut,
        guests
      );
      setAvailabilityMap(results);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Bulk availability check failed";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [propertyIds, checkIn, checkOut, guests]);

  useEffect(() => {
    checkBulkAvailability();
  }, [checkBulkAvailability]);

  return {
    availabilityMap,
    loading,
    error,
    refresh: checkBulkAvailability,
  };
}

// Hook for availability calendar
export function useAvailabilityCalendar(
  propertyId?: string,
  startDate?: string
) {
  const [calendar, setCalendar] = useState<
    { date: string; available: boolean; price?: number }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCalendar = useCallback(async () => {
    if (!propertyId) {
      setCalendar([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const calendarData = await AvailabilityService.getAvailabilityCalendar(
        propertyId,
        startDate
      );
      setCalendar(calendarData);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to load availability calendar";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [propertyId, startDate]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  return {
    calendar,
    loading,
    error,
    refresh: loadCalendar,
  };
}

// Hook for real-time availability updates using WebSocket or polling
export function useRealTimeAvailability(
  propertyId?: string,
  checkIn?: string,
  checkOut?: string,
  guests: number = 1,
  pollInterval: number = 30000 // 30 seconds
) {
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(
    null
  );
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const updateAvailability = useCallback(async () => {
    if (!propertyId || !checkIn || !checkOut) {
      return;
    }

    try {
      const result = await AvailabilityService.checkAvailability({
        propertyId,
        checkIn,
        checkOut,
        guests,
      });

      setAvailability(result);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Real-time availability update failed:", error);
    }
  }, [propertyId, checkIn, checkOut, guests]);

  // Start polling
  useEffect(() => {
    if (propertyId && checkIn && checkOut) {
      // Initial check
      updateAvailability();

      // Set up polling
      intervalRef.current = setInterval(updateAvailability, pollInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
    return undefined;
  }, [propertyId, checkIn, checkOut, guests, pollInterval, updateAvailability]);

  return {
    availability,
    lastUpdated,
    refresh: updateAvailability,
  };
}
