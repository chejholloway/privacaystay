import NetInfo, {
  NetInfoState,
  NetInfoStateType,
} from "@react-native-community/netinfo";
import { handleNetworkChange } from "./queryClient";
import { log } from "../utils/logger";

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean;
  type: string;
  isWifiEnabled?: boolean;
  strength?: number;
}

export class NetworkService {
  private static instance: NetworkService;
  private currentStatus: NetworkStatus = {
    isConnected: false,
    isInternetReachable: false,
    type: "unknown",
  };
  private listeners: ((status: NetworkStatus) => void)[] = [];
  private unsubscribe?: () => void;

  private constructor() {
    this.initialize();
  }

  public static getInstance(): NetworkService {
    if (!NetworkService.instance) {
      NetworkService.instance = new NetworkService();
    }
    return NetworkService.instance;
  }

  private async initialize(): Promise<void> {
    try {
      // Get initial network state
      const state = await NetInfo.fetch();
      this.updateStatus(state);

      // Subscribe to network state changes
      this.unsubscribe = NetInfo.addEventListener((state) => {
        this.updateStatus(state);
      });
    } catch (error) {
      log.error("Failed to initialize network service:", error);
    }
  }

  private updateStatus(state: NetInfoState): void {
    const previousStatus = { ...this.currentStatus };

    this.currentStatus = {
      isConnected: state.isConnected ?? false,
      isInternetReachable: state.isInternetReachable ?? false,
      type: state.type,
      isWifiEnabled: (state as unknown as { isWifiEnabled?: boolean })
        .isWifiEnabled,
      strength: this.getSignalStrength(state),
    };

    // Notify React Query about network changes
    if (previousStatus.isConnected !== this.currentStatus.isConnected) {
      handleNetworkChange(this.currentStatus.isConnected);
    }

    // Notify all listeners
    this.listeners.forEach((listener) => {
      try {
        listener(this.currentStatus);
      } catch (error) {
        log.error("Network status listener error:", error);
      }
    });

    log.debug("Network status updated:", this.currentStatus);
  }

  private getSignalStrength(state: NetInfoState): number | undefined {
    // Extract signal strength based on connection type
    if (state.type === NetInfoStateType.wifi && state.details) {
      return (state.details as unknown as Record<string, unknown>)
        .strength as number;
    }
    if (state.type === NetInfoStateType.cellular && state.details) {
      return (state.details as unknown as Record<string, unknown>)
        .cellularGeneration as number;
    }
    return undefined;
  }

  public getCurrentStatus(): NetworkStatus {
    return { ...this.currentStatus };
  }

  public isOnline(): boolean {
    return (
      this.currentStatus.isConnected && this.currentStatus.isInternetReachable
    );
  }

  public isOffline(): boolean {
    return !this.isOnline();
  }

  public getConnectionType(): string {
    return this.currentStatus.type;
  }

  public isWifiConnection(): boolean {
    return this.currentStatus.type === "wifi";
  }

  public isCellularConnection(): boolean {
    return this.currentStatus.type === "cellular";
  }

  public addListener(listener: (status: NetworkStatus) => void): () => void {
    this.listeners.push(listener);

    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  public removeAllListeners(): void {
    this.listeners = [];
  }

  public async refresh(): Promise<NetworkStatus> {
    try {
      const state = await NetInfo.fetch();
      this.updateStatus(state);
      return this.getCurrentStatus();
    } catch (error) {
      log.error("Failed to refresh network status:", error);
      return this.getCurrentStatus();
    }
  }

  public destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = undefined;
    }
    this.removeAllListeners();
  }
}

// Hook for using network status in components
export const useNetworkStatus = () => {
  const [status, setStatus] = React.useState<NetworkStatus>(
    NetworkService.getInstance().getCurrentStatus()
  );

  React.useEffect(() => {
    const networkService = NetworkService.getInstance();
    const unsubscribe = networkService.addListener(setStatus);

    return unsubscribe;
  }, []);

  return {
    ...status,
    isOnline: status.isConnected && status.isInternetReachable,
    isOffline: !status.isConnected || !status.isInternetReachable,
    refresh: () => NetworkService.getInstance().refresh(),
  };
};

// React import for the hook
import React from "react";
