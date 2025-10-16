# Mobile API Client

This document describes the mobile-compatible API client implementation for React Native applications.

## Features

### ✅ Core Features Implemented

- **React Native Compatibility**: Uses fetch API compatible with React Native
- **Secure Token Storage**: Integrates with Expo SecureStore or AsyncStorage
- **Network Connectivity Detection**: Uses @react-native-netinfo for network status
- **Automatic Token Management**: Handles token storage, refresh, and authentication headers
- **Request/Response Interceptors**: Customizable request and response processing
- **Retry Logic**: Exponential backoff retry mechanism for failed requests
- **Offline Queue**: Queues mutations when offline and processes when online
- **Network Restoration**: Automatically processes queued actions when connectivity returns

### 🔧 Technical Implementation

#### Authentication & Token Management

```typescript
// Secure token storage using Expo SecureStore or AsyncStorage fallback
await apiClient.setAuthToken(token);
await apiClient.clearAuthToken();

// Automatic token refresh on 401 responses
// Token is automatically added to Authorization header
```

#### Network Connectivity

```typescript
// Real-time network status monitoring
const networkStatus = await apiClient.getNetworkStatus();
console.log(networkStatus.isOnline); // boolean
console.log(networkStatus.connectionType); // 'wifi' | 'cellular' | 'ethernet' | 'unknown'

// Network state listener
const unsubscribe = apiClient.addNetworkListener((isOnline) => {
  console.log('Network status changed:', isOnline);
});
```

#### Offline Functionality

```typescript
// Automatic offline queue for mutations (POST, PUT, PATCH, DELETE)
// GET requests fail immediately when offline
// Mutations are queued and processed when online

// Monitor offline queue
const status = apiClient.getOfflineQueueStatus();
console.log(status.queueLength); // number of queued actions
console.log(status.isProcessing); // boolean

// Clear offline queue
await apiClient.clearOfflineQueue();
```

#### Request/Response Interceptors

```typescript
const config = createMobileConfig('development', {
  onRequest: async (config) => {
    // Add custom headers, modify request
    return {
      ...config,
      headers: {
        ...config.headers,
        'X-App-Version': '1.0.0',
      },
    };
  },
  onResponse: async (response) => {
    // Process response, add logging
    console.log('API Response:', response.status);
    return response;
  },
  onError: async (error) => {
    // Custom error handling, analytics
    console.error('API Error:', error.message);
  },
});
```

## Usage Examples

### Basic Setup

```typescript
import { MobileAPIClient, createMobileConfig } from '@vacation-rental/api-client';

// Create client with default mobile configuration
const config = createMobileConfig('development');
const apiClient = new MobileAPIClient(config);
```

### Authentication Flow

```typescript
// Login
const response = await apiClient.post('/auth/login', {
  email: 'user@example.com',
  password: 'password',
});

// Store token securely
if (response.data.token) {
  await apiClient.setAuthToken(response.data.token);
}

// Logout
await apiClient.post('/auth/logout');
await apiClient.clearAuthToken();
```

### Making API Requests

```typescript
// GET request
const properties = await apiClient.get('/properties');

// POST request (will be queued if offline)
const booking = await apiClient.post('/bookings', {
  propertyId: '123',
  checkIn: '2024-01-01',
  checkOut: '2024-01-07',
});

// Handle offline scenarios
try {
  await apiClient.post('/properties/123/favorite');
} catch (error) {
  if (error.code === 'NETWORK_OFFLINE') {
    console.log('Action queued for when online');
  }
}
```

### React Native Integration

```typescript
import React, { useState, useEffect } from 'react';
import { MobileAPIClient, createMobileConfig } from '@vacation-rental/api-client';

function useAPIClient() {
  const [client, setClient] = useState<MobileAPIClient | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const apiClient = new MobileAPIClient(createMobileConfig('production'));
    
    // Monitor network status
    const unsubscribe = apiClient.addNetworkListener(setIsOnline);
    
    setClient(apiClient);

    return () => {
      unsubscribe();
      apiClient.destroy();
    };
  }, []);

  return { client, isOnline };
}
```

## Configuration Options

### Mobile-Specific Configuration

```typescript
interface MobileAPIConfig {
  baseURL: string;
  timeout?: number; // Default: 15000ms
  retries?: number; // Default: 3
  enableOfflineQueue?: boolean; // Default: true
  maxOfflineActions?: number; // Default: 100
  autoRetryOnNetworkRestore?: boolean; // Default: true
  tokenRefreshEndpoint?: string; // Default: '/auth/refresh'
  headers?: Record<string, string>;
  onRequest?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
  onResponse?: (response: APIResponse) => APIResponse | Promise<APIResponse>;
  onError?: (error: APIError) => void | Promise<void>;
}
```

### Environment Configurations

```typescript
// Development
const devConfig = createMobileConfig('development');

// Staging
const stagingConfig = createMobileConfig('staging');

// Production
const prodConfig = createMobileConfig('production', {
  timeout: 20000,
  retries: 2,
  maxOfflineActions: 50,
});
```

## Dependencies

### Required Dependencies

```json
{
  "dependencies": {
    "@react-native-netinfo/netinfo": "^11.0.0",
    "expo-secure-store": "^12.0.0"
  }
}
```

### Optional Dependencies

```json
{
  "dependencies": {
    "@react-native-async-storage/async-storage": "^1.19.0"
  }
}
```

## Error Handling

### Error Types

- `NETWORK_OFFLINE`: No internet connection
- `NETWORK_ERROR`: Network request failed
- `TIMEOUT_ERROR`: Request timeout
- `AUTH_EXPIRED`: Authentication token expired
- `HTTP_ERROR`: HTTP status error (4xx, 5xx)

### Error Response Format

```typescript
interface APIError {
  code: string;
  message: string;
  status?: number;
  details?: any;
}
```

## Best Practices

### 1. Network Awareness

```typescript
// Check network status before critical operations
const networkStatus = await apiClient.getNetworkStatus();
if (!networkStatus.isOnline) {
  // Show offline UI or queue action
}
```

### 2. Offline Queue Management

```typescript
// Monitor queue status in UI
const { queueStatus } = useOfflineQueue(apiClient);

// Show queue indicator
if (queueStatus.queueLength > 0) {
  return <OfflineQueueIndicator count={queueStatus.queueLength} />;
}
```

### 3. Error Handling

```typescript
try {
  const result = await apiClient.post('/api/endpoint', data);
  return result;
} catch (error) {
  switch (error.code) {
    case 'NETWORK_OFFLINE':
      showToast('Action queued for when online');
      break;
    case 'AUTH_EXPIRED':
      redirectToLogin();
      break;
    default:
      showError(error.message);
  }
}
```

### 4. Resource Cleanup

```typescript
// Always cleanup resources
useEffect(() => {
  const apiClient = new MobileAPIClient(config);
  
  return () => {
    apiClient.destroy(); // Cleanup network listeners
  };
}, []);
```

## Testing

### Unit Tests

```typescript
// Mock network status
jest.mock('@react-native-netinfo/netinfo', () => ({
  fetch: jest.fn(() => Promise.resolve({
    isConnected: true,
    isInternetReachable: true,
    type: 'wifi',
  })),
  addEventListener: jest.fn(() => jest.fn()),
}));

// Test offline queue
test('should queue actions when offline', async () => {
  const client = new MobileAPIClient(config);
  // Test implementation
});
```

### Integration Tests

```typescript
// Test with real network conditions
test('should handle network state changes', async () => {
  // Test network state transitions
});
```

## Migration from Web API Client

### Key Differences

1. **Storage**: Uses SecureStore/AsyncStorage instead of localStorage
2. **Network Detection**: Uses NetInfo instead of navigator.onLine
3. **Offline Support**: Built-in offline queue functionality
4. **Token Management**: Automatic secure token storage
5. **Request Timeout**: Longer default timeouts for mobile networks

### Migration Steps

1. Replace `WebAPIClient` with `MobileAPIClient`
2. Update configuration using `createMobileConfig`
3. Handle offline scenarios in your UI
4. Update error handling for mobile-specific errors
5. Add network status monitoring to your components

This implementation provides a robust, mobile-optimized API client that handles the unique challenges of mobile development including intermittent connectivity, secure token storage, and offline functionality.