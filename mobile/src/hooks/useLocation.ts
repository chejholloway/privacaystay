import { useState, useEffect, useCallback } from "react";
import {
  LocationService,
  LocationInfo,
  LocationCoordinates,
} from "../services/locationService";

interface UseLocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  watchLocation?: boolean;
}

interface UseLocationReturn {
  location: LocationInfo | null;
  isLoading: boolean;
  error: string | null;
  hasPermission: boolean;
  requestLocation: () => Promise<void>;
  requestPermission: () => Promise<boolean>;
  calculateDistance: (coordinates: LocationCoordinates) => number | null;
  formatDistance: (
    coordinates: LocationCoordinates,
    unit?: "km" | "miles"
  ) => string | null;
  clearError: () => void;
}

export const useLocation = (
  options: UseLocationOptions = {}
): UseLocationReturn => {
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState(false);

  const locationService = LocationService.getInstance();

  // Check permission status on mount
  useEffect(() => {
    const checkPermission = async () => {
      const granted = await locationService.hasLocationPermission();
      setHasPermission(granted);

      // If permission is granted and we have cached location, use it
      if (granted) {
        const cached = locationService.getCachedLocation();
        if (cached) {
          setLocation(cached);
        }
      }
    };

    checkPermission();
  }, [locationService]);

  // Watch location if enabled
  useEffect(() => {
    if (!options.watchLocation || !hasPermission) return;

    let subscription: { remove?: () => void } | null = null;

    const startWatching = async () => {
      try {
        subscription = await locationService.watchLocation(
          (newLocation) => {
            setLocation(newLocation);
            setError(null);
          },
          {
            timeInterval: options.timeout || 30000,
            distanceInterval: 100,
          }
        );
      } catch (_err) {
        setError("Failed to watch location changes");
      }
    };

    startWatching();

    return () => {
      if (subscription) {
        subscription.remove?.();
      }
    };
  }, [hasPermission, options.watchLocation, options.timeout, locationService]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      setError(null);
      const granted = await locationService.requestLocationPermission();
      setHasPermission(granted);
      return granted;
    } catch (_err) {
      setError("Failed to request location permission");
      return false;
    }
  }, [locationService]);

  const requestLocation = useCallback(async (): Promise<void> => {
    if (isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const currentLocation = await locationService.getCurrentLocation();
      if (currentLocation) {
        setLocation(currentLocation);
        setHasPermission(true);
      } else {
        setError("Unable to get current location");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get location");
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, locationService]);

  const calculateDistance = useCallback(
    (coordinates: LocationCoordinates): number | null => {
      if (!location) return null;
      return locationService.calculateDistance(location, coordinates);
    },
    [location, locationService]
  );

  const formatDistance = useCallback(
    (
      coordinates: LocationCoordinates,
      unit: "km" | "miles" = "km"
    ): string | null => {
      if (!location) return null;
      return locationService.formatDistance(location, coordinates, unit);
    },
    [location, locationService]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    location,
    isLoading,
    error,
    hasPermission,
    requestLocation,
    requestPermission,
    calculateDistance,
    formatDistance,
    clearError,
  };
};
