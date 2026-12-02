// Export all optimization services and hooks
import { batteryOptimizer } from "./BatteryOptimizer";
import { backgroundTaskManager } from "./backgroundTaskManager";
import { apiBatchingService } from "./apiBatchingService";
import { intelligentRefreshService } from "./intelligentRefreshService";
import { powerEfficientLocationService } from "./powerEfficientLocationService";

export { batteryOptimizer } from "./BatteryOptimizer";
export { backgroundTaskManager } from "./backgroundTaskManager";
export { apiBatchingService } from "./apiBatchingService";
export { intelligentRefreshService } from "./intelligentRefreshService";
export { powerEfficientLocationService } from "./powerEfficientLocationService";

export type {
  BatteryOptimizationConfig,
  OptimizationState,
} from "./BatteryOptimizer";

export type {
  BackgroundTask,
  TaskExecutionResult,
} from "./backgroundTaskManager";

export type { BatchableRequest, BatchConfig } from "./apiBatchingService";

export type {
  RefreshStrategy,
  RefreshCondition,
  RefreshMetrics,
} from "./intelligentRefreshService";

export type {
  LocationTrackingConfig,
  LocationUpdate,
  GeofenceRegion,
} from "./powerEfficientLocationService";

// Convenience function to initialize all optimization services
export const initializeOptimizationServices = async (): Promise<void> => {
  // Services are initialized automatically via singleton pattern
  // This function can be used for any additional setup if needed
  console.log("Battery optimization services initialized");
};

// Convenience function to cleanup all optimization services
export const cleanupOptimizationServices = (): void => {
  batteryOptimizer.cleanup();
  backgroundTaskManager.cleanup();
  apiBatchingService.cleanup();
  intelligentRefreshService.cleanup();
  powerEfficientLocationService.cleanup();

  console.log("Battery optimization services cleaned up");
};
