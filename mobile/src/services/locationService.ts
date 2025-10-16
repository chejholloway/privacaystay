import * as Location from "expo-location";
import { Alert } from "react-native";
import log from "../utils/logger";

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
}

export interface LocationInfo extends LocationCoordinates {
  address?: string;
  city?: string;
  region?: string;
  country?: string;
}

export class LocationService {
  private static instance: LocationService;
  private currentLocation: LocationInfo | null = null;
  private permissionGranted: boolean = false;

  private constructor() {}

  static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  /**
   * Request location permissions from the user
   */
  async requestLocationPermission(): Promise<boolean> {
    try {
      // Check if location services are enabled
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        Alert.alert(
          "Location Services Disabled",
          "Please enable location services in your device settings to use location-based features.",
          [{ text: "OK" }]
        );
        return false;
      }

      // Request foreground permissions
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Location Permission Required",
          "This app needs location access to show nearby properties and provide location-based search.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Settings",
              onPress: () => {
                // On iOS, this will open the app settings
                // On Android, it will open the app info page
                Location.requestForegroundPermissionsAsync();
              },
            },
          ]
        );
        return false;
      }

      this.permissionGranted = true;
      return true;
    } catch (error) {
      log.error("Error requesting location permission:", error);
      return false;
    }
  }

  /**
   * Get the current location of the user
   */
  async getCurrentLocation(): Promise<LocationInfo | null> {
    try {
      if (!this.permissionGranted) {
        const granted = await this.requestLocationPermission();
        if (!granted) return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 10000, // 10 seconds
        distanceInterval: 100, // 100 meters
      });

      const locationInfo: LocationInfo = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      // Try to get address information
      try {
        const addresses = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });

        if (addresses.length > 0) {
          const address = addresses[0];
          locationInfo.address = [
            address.streetNumber,
            address.street,
            address.city,
            address.region,
          ]
            .filter(Boolean)
            .join(", ");
          locationInfo.city = address.city || undefined;
          locationInfo.region = address.region || undefined;
          locationInfo.country = address.country || undefined;
        }
      } catch (geocodeError) {
        log.warn("Failed to reverse geocode location:", geocodeError);
      }

      this.currentLocation = locationInfo;
      return locationInfo;
    } catch (error) {
      log.error("Error getting current location:", error);
      Alert.alert(
        "Location Error",
        "Unable to get your current location. Please try again or enter your location manually.",
        [{ text: "OK" }]
      );
      return null;
    }
  }

  /**
   * Get cached current location without making a new request
   */
  getCachedLocation(): LocationInfo | null {
    return this.currentLocation;
  }

  /**
   * Calculate distance between two coordinates in kilometers
   */
  calculateDistance(
    coord1: LocationCoordinates,
    coord2: LocationCoordinates
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(coord2.latitude - coord1.latitude);
    const dLon = this.toRadians(coord2.longitude - coord1.longitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(coord1.latitude)) *
        Math.cos(this.toRadians(coord2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return Math.round(distance * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Calculate distance between two coordinates in miles
   */
  calculateDistanceInMiles(
    coord1: LocationCoordinates,
    coord2: LocationCoordinates
  ): number {
    const distanceInKm = this.calculateDistance(coord1, coord2);
    return Math.round(distanceInKm * 0.621371 * 100) / 100; // Convert to miles and round
  }

  /**
   * Format distance for display
   */
  formatDistance(
    coord1: LocationCoordinates,
    coord2: LocationCoordinates,
    unit: "km" | "miles" = "km"
  ): string {
    const distance =
      unit === "km"
        ? this.calculateDistance(coord1, coord2)
        : this.calculateDistanceInMiles(coord1, coord2);

    if (distance < 1) {
      const meters = Math.round(distance * 1000);
      return unit === "km" ? `${meters}m` : `${Math.round(distance * 5280)}ft`;
    }

    return `${distance}${unit === "km" ? "km" : "mi"}`;
  }

  /**
   * Search for locations using geocoding
   */
  async searchLocations(query: string): Promise<LocationInfo[]> {
    try {
      if (!query || query.length < 2) return [];

      const results = await Location.geocodeAsync(query);

      return results.map((result) => ({
        latitude: result.latitude,
        longitude: result.longitude,
      }));
    } catch (error) {
      log.error("Error searching locations:", error);
      return [];
    }
  }

  /**
   * Get address from coordinates
   */
  async getAddressFromCoordinates(
    coordinates: LocationCoordinates
  ): Promise<string | null> {
    try {
      const addresses = await Location.reverseGeocodeAsync(coordinates);

      if (addresses.length > 0) {
        const address = addresses[0];
        return [
          address.streetNumber,
          address.street,
          address.city,
          address.region,
          address.country,
        ]
          .filter(Boolean)
          .join(", ");
      }

      return null;
    } catch (error) {
      log.error("Error reverse geocoding:", error);
      return null;
    }
  }

  /**
   * Check if location permissions are granted
   */
  async hasLocationPermission(): Promise<boolean> {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      return status === "granted";
    } catch (error) {
      log.error("Error checking location permission:", error);
      return false;
    }
  }

  /**
   * Watch location changes (for real-time updates)
   */
  async watchLocation(
    callback: (location: LocationInfo) => void,
    options?: {
      accuracy?: Location.Accuracy;
      timeInterval?: number;
      distanceInterval?: number;
    }
  ): Promise<Location.LocationSubscription | null> {
    try {
      if (!this.permissionGranted) {
        const granted = await this.requestLocationPermission();
        if (!granted) return null;
      }

      return await Location.watchPositionAsync(
        {
          accuracy: options?.accuracy || Location.Accuracy.Balanced,
          timeInterval: options?.timeInterval || 30000, // 30 seconds
          distanceInterval: options?.distanceInterval || 100, // 100 meters
        },
        (location) => {
          const locationInfo: LocationInfo = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };

          this.currentLocation = locationInfo;
          callback(locationInfo);
        }
      );
    } catch (error) {
      log.error("Error watching location:", error);
      return null;
    }
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Clear cached location data
   */
  clearCache(): void {
    this.currentLocation = null;
  }
}
