# API Client - Alova.js Integration

This API client uses [Alova.js](https://alova.js.org/) for HTTP requests instead of Axios. Alova.js is a lightweight, strategy-first request library that provides better React integration and caching capabilities.

## Why Alova.js?

- **Lightweight**: Smaller bundle size compared to Axios
- **React Integration**: Built-in React hooks support
- **Request Strategy**: Smart caching and request deduplication
- **TypeScript**: Full TypeScript support out of the box
- **Modern**: Uses native Fetch API under the hood

## Configuration

The API client is configured in `apiClient.ts` with:

- **Base URL**: Platform-specific (localhost for iOS, 10.0.2.2 for Android)
- **Timeout**: 30 seconds
- **Authentication**: Automatic Bearer token injection from SecureStore
- **Error Handling**: Automatic 401 handling with token cleanup

## Usage

### Basic Usage

```typescript
import { apiClient } from './services/api/apiClient';

// GET request
const response = await apiClient.get('/api/endpoint');

// POST request
const response = await apiClient.post('/api/endpoint', { data: 'value' });

// PUT request
const response = await apiClient.put('/api/endpoint', { data: 'value' });

// PATCH request
const response = await apiClient.patch('/api/endpoint', { data: 'value' });

// DELETE request
const response = await apiClient.delete('/api/endpoint');
```

### With Query Parameters

```typescript
const response = await apiClient.get('/api/endpoint', {
  params: {
    page: 1,
    limit: 10,
  },
});
```

### Using Alova Instance Directly

For advanced features like caching and React hooks:

```typescript
import { alovaInstance } from './services/api/apiClient';
import { useRequest } from 'alova';

// In a React component
function MyComponent() {
  const { data, loading, error } = useRequest(
    alovaInstance.Get('/api/endpoint')
  );

  return (
    <View>
      {loading && <ActivityIndicator />}
      {error && <Text>Error: {error.message}</Text>}
      {data && <Text>{JSON.stringify(data)}</Text>}
    </View>
  );
}
```

## Authentication

The client automatically:
1. Retrieves the access token from SecureStore
2. Adds it to the Authorization header as `Bearer ${token}`
3. Handles 401 responses by clearing tokens

## Error Handling

All API errors are caught and can be handled in the service layer or component:

```typescript
try {
  const data = await apiClient.get('/api/endpoint');
} catch (error) {
  console.error('API Error:', error);
  // Handle error
}
```

## Response Format

All responses are automatically parsed as JSON and wrapped in a `{ data: T }` format for backward compatibility with Axios-style code.

## Dependencies

- `alova`: ^3.3.4
- `alova/fetch`: Fetch adapter for React Native
- `alova/react`: React hooks integration
