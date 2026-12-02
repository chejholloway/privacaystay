import * as Location from "expo-location";
import { AppState, AppStateStatus } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { batteryOptimizer } from "./BatteryOptimizer";
import { NetworkService } from "../networkService";
import {
  LocationService,
  LocationInfo,
  LocationCoordinates,
} from "../locationService";
import { logger } from "../logging/Logger";

export interface LocationTrackingConfig {
  enableAdaptiveAccuracy: boolean;
  enableGeofencing: boolean;
  enableSignificantLocationChanges: boolean;
  minDistanceThreshold: number; // meters
  maxLocationAge: number; // milliseconds
  batteryOptimizedMode: boolean;
}

export interface LocationUpdate {
  location: LocationInfo;
  timestamp: number;
  accuracy: number;
  source: "gps" | "network" | "passive" | "cached";
  batteryLevel?: number;
  networkType?: string;
}

export interface GeofenceRegion {
  id: string;
  center: LocationCoordinates;
  radius: number; // meters
  isActive: boolean;
  onEnter?: (location: LocationInfo) => void;
  onExit?: (location: LocationInfo) => void;
}

class PowerEfficientLocationService {
  private static instance: PowerEfficientLocationService;
  private config: LocationTrackingConfig;
  private locationService: LocationService;
  private networkService: NetworkService;

  private currentSubscription: Location.LocationSubscription | null = null;
  private lastKnownLocation: LocationUpdate | null = null;
  private locationHistory: LocationUpdate[] = [];
  private geofenceRegions: Map<string, GeofenceRegion> = new Map();

  private isAppActive: boolean = true;
  private isTracking: boolean = false;
  private trackingListeners: ((update: LocationUpdate) => void)[] = [];

  private readonly LOCATION_CACHE_KEY = "@cached_location";
  private readonly CONFIG_CACHE_KEY = "@location_config";
  private readonly MAX_HISTORY_SIZE = 50;

  private constructor() {
    this.locationService = LocationService.getInstance();
    this.networkService = NetworkService.getInstance();

    this.config = {
      enableAdaptiveAccuracy: true,
      enableGeofencing: true,
      enableSignificantLocationChanges: true,
      minDistanceThreshold: 50, // 50 meters
      maxLocationAge: 5 * 60 * 1000, // 5 minutes
      batteryOptimizedMode: true,
    };

    this.initialize();
  }

  public static getInstance(): PowerEfficientLocationService {
    if (!PowerEfficientLocationService.instance) {
      PowerEfficientLocationService.instance =
        new PowerEfficientLocationService();
    }
    return PowerEfficientLocationService.instance;
  }

  private async initialize(): Promise<void> {
    try {
      // Load configuration and cached location
      await this.loadConfiguration();
      await this.loadCachedLocation();

      // Set up app state monitoring
      AppState.addEventListener("change", this.handleAppStateChange.bind(this));

      // Monitor battery optimization changes
      batteryOptimizer.addListener(this.handleOptimizationChange.bind(this));

      logger.info("Power-efficient location service initialized");
    } catch (error) {
      logger.error(
        "Failed to initialize power-efficient location service:",
        error
      );
    }
  }

  private handleAppStateChange(nextAppState: AppStateStatus): void {
    const wasActive = this.isAppActive;
    this.isAppActive = nextAppState === "active";

    if (wasActive !== this.isAppActive) {
      if (this.isTracking) {
        this.adjustTrackingForAppState();
      }
    }
  }

  private handleOptimizationChange(): void {
    if (this.isTracking) {
      this.adjustTrackingForBatteryOptimization();
    }
  }

  public async startTracking(
    options: {
      accuracy?: Location.Accuracy;
      distanceInterval?: number;
      timeInterval?: number;
      enableBackgroundTracking?: boolean;
    } = {}
  ): Promise<boolean> {
    try {
      // Check permissions
      const hasPermission = await this.locationService.hasLocationPermission();
      if (!hasPermission) {
        const granted = await this.locationService.requestLocationPermission();
        if (!granted) {
          return false;
        }
      }

      // Stop existing tracking
      if (this.isTracking) {
        await this.stopTracking();
      }

      // Configure tracking parameters based on current conditions
      const trackingConfig = this.getOptimalTrackingConfig(options);

      // Start location tracking
      this.currentSubscription = await Location.watchPositionAsync(
        trackingConfig,
        this.handleLocationUpdate.bind(this)
      );

      this.isTracking = true;
      logger.info("Power-efficient location tracking started", trackingConfig);

      return true;
    } catch (error) {
      logger.error("Failed to start location tracking:", error);
      return false;
    }
  }

  public async stopTracking(): Promise<void> {
    if (this.currentSubscription) {
      this.currentSubscription.remove();
      this.currentSubscription = null;
    }

    this.isTracking = false;
    logger.info("Location tracking stopped");
  }

  private getOptimalTrackingConfig(userOptions: any): Location.LocationOptions {
    const optimizationState = batteryOptimizer.getOptimizationState();
    let baseConfig: Location.LocationOptions = {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 30000, // 30 seconds
      distanceInterval: this.config.minDistanceThreshold,
    };

    // Apply user preferences
    if (userOptions.accuracy) {
      baseConfig.accuracy = userOptions.accuracy;
    }
    if (userOptions.timeInterval) {
      baseConfig.timeInterval = userOptions.timeInterval;
    }
    if (userOptions.distanceInterval) {
      baseConfig.distanceInterval = userOptions.distanceInterval;
    }

    // Apply battery optimizations
    if (this.config.batteryOptimizedMode) {
      baseConfig = this.applyBatteryOptimizations(
        baseConfig,
        optimizationState
      );
    }

    // Apply app state optimizations
    if (!this.isAppActive) {
      baseConfig = this.applyBackgroundOptimizations(baseConfig);
    }

    // Apply network-based optimizations
    baseConfig = this.applyNetworkOptimizations(baseConfig);

    return baseConfig;
  }

  private applyBatteryOptimizations(
    config: Location.LocationOptions,
    optimizationState: any
  ): Location.LocationOptions {
    const optimizedConfig = { ...config };

    switch (optimizationState.optimizationLevel) {
      case "aggressive":
        optimizedConfig.accuracy = Location.Accuracy.Low;
        optimizedConfig.timeInterval = Math.max(
          optimizedConfig.timeInterval! * 4,
          120000
        ); // Min 2 minutes
        optimizedConfig.distanceInterval = Math.max(
          optimizedConfig.distanceInterval! * 2,
          200
        ); // Min 200m
        break;

      case "conservative":
        optimizedConfig.accuracy = Location.Accuracy.Balanced;
        optimizedConfig.timeInterval = Math.max(
          optimizedConfig.timeInterval! * 2,
          60000
        ); // Min 1 minute
        optimizedConfig.distanceInterval = Math.max(
          optimizedConfig.distanceInterval! * 1.5,
          100
        ); // Min 100m
        break;

      default:
        // Normal mode - use base config
        break;
    }

    return optimizedConfig;
  }

  private applyBackgroundOptimizations(
    config: Location.LocationOptions
  ): Location.LocationOptions {
    const backgroundConfig = { ...config };

    // Reduce accuracy and increase intervals for background tracking
    backgroundConfig.accuracy = Location.Accuracy.Low;
    backgroundConfig.timeInterval = Math.max(
      backgroundConfig.timeInterval! * 3,
      180000
    ); // Min 3 minutes
    backgroundConfig.distanceInterval = Math.max(
      backgroundConfig.distanceInterval! * 2,
      200
    ); // Min 200m

    return backgroundConfig;
  }

  private applyNetworkOptimizations(
    config: Location.LocationOptions
  ): Location.LocationOptions {
    const networkConfig = { ...config };

    if (this.networkService.isCellularConnection()) {
      // On cellular, prefer less frequent but more accurate updates
      networkConfig.timeInterval = Math.max(
        networkConfig.timeInterval! * 1.5,
        45000
      ); // Min 45 seconds
      networkConfig.accuracy = Location.Accuracy.High; // Get good accuracy when we do update
    }

    if (!this.networkService.isOnline()) {
      // When offline, reduce frequency significantly
      networkConfig.timeInterval = Math.max(
        networkConfig.timeInterval! * 5,
        300000
      ); // Min 5 minutes
      networkConfig.accuracy = Location.Accuracy.Low;
    }

    return networkConfig;
  }

  private async handleLocationUpdate(
    locationData: Location.LocationObject
  ): Promise<void> {
    try {
      const location: LocationInfo = {
        latitude: locationData.coords.latitude,
        longitude: locationData.coords.longitude,
      };

      // Try to get address information if network is available and app is active
      if (this.networkService.isOnline() && this.isAppActive) {
        try {
          const address =
            await this.locationService.getAddressFromCoordinates(location);
          if (address) {
            location.address = address;
          }
        } catch (error) {
          // Ignore geocoding errors to avoid blocking location updates
          logger.debug("Geocoding failed for location update:", error);
        }
      }

      const update: LocationUpdate = {
        location,
        timestamp: Date.now(),
        accuracy: locationData.coords.accuracy || 0,
        source: this.determineLocationSource(locationData),
        networkType: this.networkService.getConnectionType(),
      };

      // Check if this update is significant enough to process
      if (!this.isSignificantLocationChange(update)) {
        return;
      }

      // Update internal state
      this.lastKnownLocation = update;
      this.addToHistory(update);

      // Cache the location
      await this.cacheLocation(update);

      // Check geofences
      if (this.config.enableGeofencing) {
        this.checkGeofences(update);
      }

      // Notify listeners
      this.notifyListeners(update);

      logger.debug("Location update processed", {
        lat: location.latitude,
        lng: location.longitude,
        accuracy: update.accuracy,
        source: update.source,
      });
    } catch (error) {
      logger.error("Error processing location update:", error);
    }
  }

  private determineLocationSource(
    locationData: Location.LocationObject
  ): "gps" | "network" | "passive" {
    // This is a simplified determination - in practice, you might have more sophisticated logic
    if (locationData.coords.accuracy && locationData.coords.accuracy < 20) {
      return "gps";
    } else if (
      locationData.coords.accuracy &&
      locationData.coords.accuracy < 100
    ) {
      return "network";
    } else {
      return "passive";
    }
  }

  private isSignificantLocationChange(update: LocationUpdate): boolean {
    if (!this.lastKnownLocation) {
      return true; // First location is always significant
    }

    // Check distance threshold
    const distance =
      this.locationService.calculateDistance(
        this.lastKnownLocation.location,
        update.location
      ) * 1000; // Convert to meters

    if (distance < this.config.minDistanceThreshold) {
      return false;
    }

    // Check time threshold
    const timeDiff = update.timestamp - this.lastKnownLocation.timestamp;
    if (timeDiff < 10000) {
      // Less than 10 seconds
      return false;
    }

    // Check accuracy improvement
    if (update.accuracy > this.lastKnownLocation.accuracy * 2) {
      return false; // Much worse accuracy
    }

    return true;
  }

  private addToHistory(update: LocationUpdate): void {
    this.locationHistory.push(update);

    // Limit history size
    if (this.locationHistory.length > this.MAX_HISTORY_SIZE) {
      this.locationHistory = this.locationHistory.slice(-this.MAX_HISTORY_SIZE);
    }
  }

  private checkGeofences(update: LocationUpdate): void {
    this.geofenceRegions.forEach((region, regionId) => {
      if (!region.isActive) return;

      const distance =
        this.locationService.calculateDistance(update.location, region.center) *
        1000; // Convert to meters

      const isInside = distance <= region.radius;
      const wasInside = this.wasInsideGeofence(regionId);

      if (isInside && !wasInside && region.onEnter) {
        logger.info(`Entered geofence: ${regionId}`);
        region.onEnter(update.location);
      } else if (!isInside && wasInside && region.onExit) {
        logger.info(`Exited geofence: ${regionId}`);
        region.onExit(update.location);
      }
    });
  }

  private wasInsideGeofence(regionId: string): boolean {
    if (!this.lastKnownLocation) return false;

    const region = this.geofenceRegions.get(regionId);
    if (!region) return false;

    const distance =
      this.locationService.calculateDistance(
        this.lastKnownLocation.location,
        region.center
      ) * 1000; // Convert to meters

    return distance <= region.radius;
  }

  private notifyListeners(update: LocationUpdate): void {
    this.trackingListeners.forEach((listener) => {
      try {
        listener(update);
      } catch (error) {
        logger.error("Location listener error:", error);
      }
    });
  }

  private adjustTrackingForAppState(): void {
    if (this.isTracking && this.currentSubscription) {
      // Restart tracking with optimized configuration
      this.stopTracking().then(() => {
        this.startTracking();
      });
    }
  }

  private adjustTrackingForBatteryOptimization(): void {
    if (this.isTracking && this.currentSubscription) {
      // Restart tracking with battery-optimized configuration
      this.stopTracking().then(() => {
        this.startTracking();
      });
    }
  }

  // Public API
  public getCurrentLocation(maxAge?: number): LocationUpdate | null {
    if (!this.lastKnownLocation) return null;

    const age = Date.now() - this.lastKnownLocation.timestamp;
    const maxLocationAge = maxAge || this.config.maxLocationAge;

    if (age > maxLocationAge) {
      return null; // Location is too old
    }

    return this.lastKnownLocation;
  }

  public async getLocationWithFallback(
    options: {
      maxAge?: number;
      timeout?: number;
      fallbackToCached?: boolean;
    } = {}
  ): Promise<LocationUpdate | null> {
    const {
      maxAge = this.config.maxLocationAge,
      timeout = 10000,
      fallbackToCached = true,
    } = options;

    // Try to get current cached location first
    const cached = this.getCurrentLocation(maxAge);
    if (cached) {
      return cached;
    }

    // Try to get fresh location
    try {
      const freshLocation = await Promise.race([
        this.locationService.getCurrentLocation(),
        new Promise<null>((_, reject) =>
          setTimeout(() => reject(new Error("Location timeout")), timeout)
        ),
      ]);

      if (freshLocation) {
        const update: LocationUpdate = {
          location: freshLocation,
          timestamp: Date.now(),
          accuracy: 0, // Unknown accuracy for manual fetch
          source: "gps",
        };

        this.lastKnownLocation = update;
        await this.cacheLocation(update);
        return update;
      }
    } catch (error) {
      logger.warn("Failed to get fresh location:", error);
    }

    // Fallback to any cached location if allowed
    if (fallbackToCached && this.lastKnownLocation) {
      return this.lastKnownLocation;
    }

    return null;
  }

  public addGeofence(region: GeofenceRegion): void {
    this.geofenceRegions.set(region.id, region);
    logger.info(`Geofence added: ${region.id}`);
  }

  public removeGeofence(regionId: string): void {
    this.geofenceRegions.delete(regionId);
    logger.info(`Geofence removed: ${regionId}`);
  }

  public addTrackingListener(
    listener: (update: LocationUpdate) => void
  ): () => void {
    this.trackingListeners.push(listener);

    return () => {
      const index = this.trackingListeners.indexOf(listener);
      if (index > -1) {
        this.trackingListeners.splice(index, 1);
      }
    };
  }

  public getLocationHistory(since?: number): LocationUpdate[] {
    if (since) {
      return this.locationHistory.filter((update) => update.timestamp >= since);
    }
    return [...this.locationHistory];
  }

  public updateConfiguration(newConfig: Partial<LocationTrackingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.saveConfiguration();

    // Restart tracking if active to apply new configuration
    if (this.isTracking) {
      this.adjustTrackingForAppState();
    }
  }

  public getConfiguration(): LocationTrackingConfig {
    return { ...this.config };
  }

  // Storage methods
  private async loadConfiguration(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.CONFIG_CACHE_KEY);
      if (stored) {
        this.config = { ...this.config, ...JSON.parse(stored) };
      }
    } catch (error) {
      logger.error("Failed to load location configuration:", error);
    }
  }

  private async saveConfiguration(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.CONFIG_CACHE_KEY,
        JSON.stringify(this.config)
      );
    } catch (error) {
      logger.error("Failed to save location configuration:", error);
    }
  }

  private async loadCachedLocation(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.LOCATION_CACHE_KEY);
      if (stored) {
        this.lastKnownLocation = JSON.parse(stored);
      }
    } catch (error) {
      logger.error("Failed to load cached location:", error);
    }
  }

  private async cacheLocation(update: LocationUpdate): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.LOCATION_CACHE_KEY,
        JSON.stringify(update)
      );
    } catch (error) {
      logger.error("Failed to cache location:", error);
    }
  }

  public cleanup(): void {
    this.stopTracking();
    this.trackingListeners = [];
    this.geofenceRegions.clear();
    this.locationHistory = [];

    logger.info("Power-efficient location service cleaned up");
  }
}

export const powerEfficientLocationService =
  PowerEfficientLocationService.getInstance();
