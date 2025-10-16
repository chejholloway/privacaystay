# Shared Packages

This directory contains shared packages for the vacation rental platform that can be used across web and mobile applications. Built with Nx monorepo architecture for optimal code sharing and maintainability.

## 📦 Packages Overview

### @vacation-rental/shared-types
**Core TypeScript definitions for cross-platform consistency**
- Core entity types (User, Property, Booking, Review, Message)
- API response and pagination interfaces
- Search filters and property type enums
- Authentication and user session types
- Map integration and location types
- Price breakdown and user preference interfaces

### @vacation-rental/shared-utils
**Utility functions for common operations across platforms**
- **Date utilities**: Formatting, validation, night calculations, date ranges
- **Validation utilities**: Email/phone validation, form validation, search filter validation
- **Format utilities**: Currency formatting, number formatting, guest counts, file sizes
- **Search utilities**: Query building, client-side filtering, sorting, suggestions
- **Price utilities**: Total calculations, discount application, price range formatting

### @vacation-rental/api-client
**Platform-agnostic API client with intelligent networking**
- **Base API client**: Retry logic, error handling, request/response interceptors
- **Platform implementations**: Web (fetch API) and Mobile (React Native compatible)
- **Service classes**: Property, User, Booking, and Authentication APIs
- **Configuration management**: Environment-specific configs with auth token handling
- **Network resilience**: Automatic retry with exponential backoff, connectivity detection

## 🚀 Usage Examples

### Web Application Integration
```typescript
import { createAPIServices, getConfig, createAuthenticatedConfig } from '@vacation-rental/api-client';
import { formatCurrency, validateSearchFilters, calculateTotalPrice } from '@vacation-rental/shared-utils';
import type { Property, SearchFilters, User } from '@vacation-rental/shared-types';

// Initialize API services for web platform
const baseConfig = getConfig('production');
const authConfig = createAuthenticatedConfig(baseConfig, userToken);
const api = createAPIServices('web', authConfig);

// Search properties with validation
const filters: SearchFilters = {
  guests: 2,
  checkIn: '2024-01-01',
  checkOut: '2024-01-07',
  sortBy: 'price_low',
  minPrice: 100,
  maxPrice: 300
};

const validation = validateSearchFilters(filters);
if (validation.isValid) {
  const properties = await api.property.searchProperties(filters);
}

// Format pricing information
const priceBreakdown = calculateTotalPrice(150, '2024-01-01', '2024-01-07', 25, 12, 8.5);
const displayPrice = formatCurrency(priceBreakdown.totalPrice, 'USD');
```

### Mobile Application (React Native)
```typescript
import { createAPIServices, getConfig } from '@vacation-rental/api-client';
import { calculateNights, formatDateRange, filterProperties } from '@vacation-rental/shared-utils';
import type { Booking, Property, SearchFilters } from '@vacation-rental/shared-types';

// Initialize API services for mobile platform
const api = createAPIServices('mobile', getConfig('production'));

// Handle offline scenarios with client-side filtering
const cachedProperties: Property[] = await getCachedProperties();
const filteredProperties = filterProperties(cachedProperties, filters);

// Date and booking utilities
const nights = calculateNights('2024-01-01', '2024-01-07');
const dateRange = formatDateRange('2024-01-01', '2024-01-07');

// Create booking with error handling
try {
  const booking = await api.booking.createBooking({
    property_id: 'prop-123',
    check_in: '2024-01-01',
    check_out: '2024-01-07',
    guests: 2
  });
} catch (error) {
  // Handle API errors with built-in retry logic
  console.error('Booking failed:', error.message);
}
```

## 🛠️ Development & Building

### Build Commands
```bash
# Build all shared packages
npx nx run-many --target=build --projects=shared-types,shared-utils,api-client

# Build individual packages
npx nx run shared-types:build
npx nx run shared-utils:build
npx nx run api-client:build

# Clean build artifacts
npx nx run-many --target=clean --projects=shared-types,shared-utils,api-client
```

### Development Workflow
The packages are configured as an Nx workspace with intelligent dependency management:
- Changes to `shared-types` automatically trigger rebuilds of dependent packages
- Nx caching optimizes build times by only rebuilding changed packages
- TypeScript project references ensure proper type checking across packages

### Package Dependencies
```
api-client
├── shared-types
└── shared-utils
    └── shared-types
```

## 🏗️ Architecture Benefits

### Cross-Platform Consistency
- **Shared Business Logic**: Common validation, formatting, and calculation logic
- **Type Safety**: Full TypeScript support with shared interfaces across platforms
- **API Consistency**: Unified API client behavior with platform-specific optimizations

### Maintainability & Scalability
- **Single Source of Truth**: Centralized types and utilities prevent code drift
- **Modular Design**: Easy to add new platforms, services, or utility functions
- **Dependency Management**: Nx workspace handles complex inter-package dependencies

### Performance & Reliability
- **Intelligent Caching**: Nx build caching reduces development and CI times
- **Network Resilience**: Built-in retry logic, error handling, and offline support
- **Platform Optimization**: Web and mobile clients optimized for their respective environments

### Developer Experience
- **IntelliSense Support**: Full IDE support with TypeScript definitions
- **Consistent APIs**: Same interface across web and mobile with platform-specific implementations
- **Error Handling**: Comprehensive error types and handling strategies

## 📁 Package Structure
```
packages/
├── shared-types/          # TypeScript definitions
│   ├── src/
│   │   └── index.ts      # Core types and interfaces
│   ├── package.json
│   └── tsconfig.json
├── shared-utils/          # Utility functions
│   ├── src/
│   │   ├── date-utils.ts
│   │   ├── validation-utils.ts
│   │   ├── format-utils.ts
│   │   ├── search-utils.ts
│   │   └── price-utils.ts
│   └── package.json
└── api-client/           # API client library
    ├── src/
    │   ├── platforms/    # Platform-specific implementations
    │   ├── services/     # API service classes
    │   ├── base-api-client.ts
    │   ├── api-factory.ts
    │   └── config.ts
    └── package.json
```