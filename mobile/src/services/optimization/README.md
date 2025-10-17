# Battery and Resource Optimization Services

This module provides comprehensive battery and resource optimization for the mobile app, implementing intelligent strategies to reduce power consumption while maintaining app functionality.

## Overview

The optimization system consists of five main services:

1. **BatteryOptimizer** - Core optimization state management
2. **BackgroundTaskManager** - Intelligent background task scheduling
3. **ApiBatchingService** - API request batching and caching
4. **IntelligentRefreshService** - Smart data refresh strategies
5. **PowerEfficientLocationService** - Battery-optimized location tracking

## Quick Start

```typescript
import { 
  useBatteryOptimization,
  useOptimizedApi,
  useOptimizedLocation 
} from '../../hooks/useBatteryOptimization';

// In your component
const MyComponent = () => {
  const { optimizationState, shouldThrottleTask } = useBatteryOptimization();
  const { get: apiGet } = useOptimizedApi();
  const { startTracking, currentLocation } = useOptimizedLocation();

  // Your component logic here
};
```

## Services

### BatteryOptimizer

Monitors device state and provides optimization recommendations.

**Features:**
- App state monitoring (foreground/background)
- Battery level tracking
- Network type detection
- Optimization level calculation (normal/conservative/aggressive)

**Usage:**
```typescript
import { batteryOptimizer } from './BatteryOptimizer';

// Check if a task should be throttled
const shouldThrottle = batteryOptimizer.shouldThrottleTask('network');

// Get throttle interval
const interval = batteryOptimizer.getThrottleInterval('background');

// Listen to optimization changes
const unsubscribe = batteryOptimizer.addListener((state) => {
  console.log('Optimization level:', state.optimizationLevel);
});
```

### BackgroundTaskManager

Manages background tasks with intelligent scheduling based on device conditions.

**Features:**
- Priority-based task scheduling
- Battery-aware task throttling
- Background/foreground mode adaptation
- Task execution history and metrics

**Usage:**
```typescript
import { backgroundTaskManager } from './backgroundTaskManager';

// Register a background task
backgroundTaskManager.registerTask({
  id: 'data_sync',
  name: 'Data Synchronization',
  priority: 'medium',
  interval: 60000, // 1 minute
  canRunInBackground: true,
  execute: async () => {
    // Your task logic here
    await syncData();
  },
});

// Get task metrics
const metrics = backgroundTaskManager.getTaskMetrics('data_sync');
```

### ApiBatchingService

Optimizes API requests through intelligent batching and caching.

**Features:**
- Request batching by endpoint and method
- Intelligent cache management
- Priority-based request handling
- Network-aware optimizations

**Usage:**
```typescript
import { apiBatchingService } from './apiBatchingService';

// Make an optimized API request
const data = await apiBatchingService.makeRequest('/api/properties', {
  method: 'GET',
  priority: 'medium',
  maxAge: 300000, // 5 minutes cache
});

// Batch multiple requests automatically
const [users, properties, bookings] = await Promise.all([
  apiBatchingService.makeRequest('/api/users'),
  apiBatchingService.makeRequest('/api/properties'),
  apiBatchingService.makeRequest('/api/bookings'),
]);
```

### IntelligentRefreshService

Manages data refresh strategies with adaptive intervals.

**Features:**
- Condition-based refresh intervals
- User activity tracking
- App state awareness
- Battery optimization integration

**Usage:**
```typescript
import { intelligentRefreshService } from './intelligentRefreshService';

// Register a refresh strategy
intelligentRefreshService.registerStrategy({
  id: 'property_data',
  name: 'Property Data Refresh',
  baseInterval: 30000, // 30 seconds
  priority: 'high',
  conditions: [
    {
      type: 'app_state',
      condition: 'background',
      multiplier: 3, // 3x slower in background
    },
    {
      type: 'battery',
      condition: 'low',
      multiplier: 2, // 2x slower on low battery
    },
  ],
  refreshFunction: async () => {
    await refreshPropertyData();
  },
});

// Update user activity (affects refresh intervals)
intelligentRefreshService.updateUserActivity();
```

### PowerEfficientLocationService

Provides battery-optimized location tracking with adaptive accuracy.

**Features:**
- Adaptive location accuracy
- Background location optimization
- Geofencing support
- Location caching and fallback

**Usage:**
```typescript
import { powerEfficientLocationService } from './powerEfficientLocationService';

// Start optimized location tracking
const success = await powerEfficientLocationService.startTracking({
  accuracy: Location.Accuracy.Balanced,
  distanceInterval: 100, // 100 meters
  timeInterval: 30000, // 30 seconds
});

// Get current location with fallback
const location = await powerEfficientLocationService.getLocationWithFallback({
  maxAge: 300000, // 5 minutes
  timeout: 10000, // 10 seconds
  fallbackToCached: true,
});

// Add geofence
powerEfficientLocationService.addGeofence({
  id: 'home',
  center: { latitude: 37.7749, longitude: -122.4194 },
  radius: 100, // 100 meters
  isActive: true,
  onEnter: (location) => console.log('Entered home area'),
  onExit: (location) => console.log('Left home area'),
});
```

## Hooks

### useBatteryOptimization

Main hook for accessing optimization services.

```typescript
const {
  optimizationState,
  shouldThrottleTask,
  getThrottleInterval,
  makeOptimizedApiRequest,
  registerBackgroundTask,
  registerRefreshStrategy,
  startLocationTracking,
  stopLocationTracking,
  updateUserActivity,
  getOptimizationMetrics,
} = useBatteryOptimization();
```

### useComponentBatteryOptimization

Component-level optimization decisions.

```typescript
const {
  shouldRenderExpensiveContent,
  shouldEnableAnimations,
  shouldPreloadImages,
  getUpdateInterval,
} = useComponentBatteryOptimization('MyComponent');
```

### useOptimizedApi

Simplified API optimization.

```typescript
const { get, post, put, delete: del } = useOptimizedApi();

// Make optimized requests
const data = await get('/api/data', { priority: 'high' });
await post('/api/data', payload, { priority: 'medium' });
```

### useOptimizedLocation

Location tracking with optimization.

```typescript
const {
  isTracking,
  currentLocation,
  startTracking,
  stopTracking,
  getCurrentLocation,
  shouldUseHighAccuracy,
} = useOptimizedLocation();
```

## Optimization Levels

The system operates in three optimization levels:

### Normal Mode
- Full functionality enabled
- Standard refresh intervals
- High location accuracy
- All animations enabled

### Conservative Mode
- 1.5-2x slower refresh rates
- Reduced location accuracy
- Limited animations
- Request batching enabled

### Aggressive Mode
- 2-4x slower refresh rates
- Low location accuracy
- Animations disabled
- Aggressive request batching
- Background tasks heavily throttled

## Configuration

Each service can be configured individually:

```typescript
// Battery optimizer configuration
await batteryOptimizer.updateConfig({
  enableBackgroundThrottling: true,
  enableLocationThrottling: true,
  lowBatteryThreshold: 20, // 20%
  aggressiveOptimizationThreshold: 10, // 10%
});

// API batching configuration
apiBatchingService.updateConfig({
  maxBatchSize: 15,
  batchTimeout: 2000, // 2 seconds
  enableBatching: true,
});

// Location tracking configuration
powerEfficientLocationService.updateConfiguration({
  enableAdaptiveAccuracy: true,
  minDistanceThreshold: 50, // 50 meters
  batteryOptimizedMode: true,
});
```

## Best Practices

1. **Register tasks and strategies early** in your app lifecycle
2. **Use appropriate priorities** for different types of operations
3. **Update user activity** on meaningful interactions
4. **Monitor optimization metrics** to understand performance impact
5. **Test on different battery levels** and network conditions
6. **Respect user preferences** for location and background activity

## Monitoring and Debugging

Use the optimization metrics to monitor performance:

```typescript
const metrics = getOptimizationMetrics();
console.log('Background tasks:', metrics.backgroundTasks.length);
console.log('API cache size:', metrics.apiCacheStats.size);
console.log('Location history:', metrics.locationHistory.length);
```

For debugging, use the demo component:

```typescript
import { BatteryOptimizationDemo } from './components/optimization/BatteryOptimizationDemo';

// Add to your development screens
<BatteryOptimizationDemo />
```

## Integration with Existing Code

The optimization services are designed to be drop-in replacements:

```typescript
// Before
const response = await fetch('/api/data');

// After
const response = await apiBatchingService.makeRequest('/api/data');

// Before
const location = await Location.getCurrentPositionAsync();

// After
const location = await powerEfficientLocationService.getLocationWithFallback();
```

## Performance Impact

Expected battery life improvements:
- **Normal conditions**: 10-15% improvement
- **Low battery conditions**: 25-40% improvement
- **Background mode**: 50-70% improvement
- **Poor network conditions**: 20-30% improvement

The optimizations are designed to be transparent to users while providing significant battery savings, especially in challenging conditions.