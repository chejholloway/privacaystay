# Design Document

## Overview

This design addresses the UI layout improvements for the rental platform by implementing consistent navigation components, enhanced property display options, and expanding the property database. The solution will maintain the existing Next.js 13+ app router structure while adding new layout components and view management functionality.

## Architecture

### Component Hierarchy
```
RootLayout (app/layout.tsx)
├── Header Component (new)
├── Page Content (children)
└── Footer Component (new)
```

### View Management System
```
PropertyListings Component
├── ViewToggle Component (Grid/List)
├── PropertyGrid Component (3x3 layout)
└── PropertyList Component (vertical layout)
```

### Data Layer Enhancement
```
Database Layer
├── Enhanced Property Seeding (50-100 properties)
├── Property Type Categorization
└── Realistic Data Generation
```

## Components and Interfaces

### 1. Header Component (`components/header.tsx`)
**Purpose**: Consistent navigation across all pages
**Features**:
- Logo and brand identity
- Main navigation menu
- User authentication state
- Responsive design for mobile/desktop

**Props Interface**:
```typescript
interface HeaderProps {
  user?: User | null;
  currentPath?: string;
}
```

### 2. Footer Component (`components/footer.tsx`)
**Purpose**: Consistent footer information across all pages
**Features**:
- Company information and links
- Legal pages (Privacy, Terms)
- Social media links
- Contact information

**Props Interface**:
```typescript
interface FooterProps {
  variant?: 'default' | 'minimal';
}
```

### 3. View Toggle Component (`components/view-toggle.tsx`)
**Purpose**: Switch between grid and list views
**Features**:
- Grid/List toggle buttons
- Session persistence of view preference
- Visual feedback for active view

**Props Interface**:
```typescript
interface ViewToggleProps {
  currentView: 'grid' | 'list';
  onViewChange: (view: 'grid' | 'list') => void;
}
```

### 4. Property Grid Component (`components/property-grid.tsx`)
**Purpose**: Display properties in 3x3 grid layout
**Features**:
- Responsive grid (3x3 on desktop, adaptive on mobile)
- Pagination or infinite scroll
- Loading states

**Props Interface**:
```typescript
interface PropertyGridProps {
  properties: Property[];
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}
```

### 5. Property List Component (`components/property-list.tsx`)
**Purpose**: Display properties in vertical list layout
**Features**:
- Horizontal property cards
- More detailed information display
- Efficient scrolling

**Props Interface**:
```typescript
interface PropertyListProps {
  properties: Property[];
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}
```

### 6. Enhanced Property Card Components
**Grid Card** (`components/property-card-grid.tsx`):
- Compact vertical layout
- Essential information only
- Optimized for 3x3 grid

**List Card** (`components/property-card-list.tsx`):
- Horizontal layout
- Extended property details
- Larger images and more amenities

## Data Models

### Enhanced Property Data Structure
The existing Property interface will be extended with additional realistic data:

```typescript
interface EnhancedPropertySeed {
  // Existing fields from Property interface
  // Plus additional variety:
  property_type: 'apartment' | 'house' | 'condo' | 'townhouse' | 'studio' | 'villa';
  neighborhood: string;
  year_built?: number;
  square_feet?: number;
  parking_spaces?: number;
  pet_friendly: boolean;
  smoking_allowed: boolean;
  check_in_time: string;
  check_out_time: string;
  house_rules: string[];
  nearby_attractions: string[];
}
```

### View Preference Storage
```typescript
interface ViewPreference {
  userId?: string;
  sessionId: string;
  viewType: 'grid' | 'list';
  timestamp: string;
}
```

## Error Handling

### Component Error Boundaries
- Wrap main layout components in error boundaries
- Graceful fallbacks for failed component renders
- User-friendly error messages

### Data Loading States
- Loading skeletons for property grids/lists
- Error states for failed property loads
- Retry mechanisms for network failures

### View Persistence Errors
- Fallback to default grid view if preference loading fails
- Silent error handling for non-critical view preference storage

## Testing Strategy

### Component Testing
- Unit tests for all new components using Jest/React Testing Library
- Visual regression tests for layout consistency
- Responsive design testing across breakpoints

### Integration Testing
- End-to-end tests for view switching functionality
- Navigation consistency across pages
- Property display accuracy in both views

### Performance Testing
- Load testing with 50-100 properties
- Rendering performance for grid vs list views
- Memory usage optimization for large property lists

## Implementation Details

### Layout Integration
1. **Root Layout Update**: Modify `app/layout.tsx` to include Header and Footer
2. **Page Layout Consistency**: Ensure all pages use consistent spacing and structure
3. **Navigation Integration**: Update existing Navbar component or replace with new Header

### View Management
1. **State Management**: Use React Context or local state for view preferences
2. **Session Persistence**: Store view preference in sessionStorage
3. **URL State**: Optionally reflect view state in URL parameters

### Database Seeding
1. **Property Generation**: Create realistic property data with varied:
   - Locations across different cities/states
   - Price ranges ($50-$1000+ per night)
   - Property types and sizes
   - Amenity combinations
   - High-quality stock images
2. **Data Diversity**: Ensure good distribution of:
   - Geographic locations
   - Price points
   - Property features
   - Availability patterns

### Responsive Design
1. **Grid Breakpoints**:
   - Mobile: 1 column
   - Tablet: 2 columns
   - Desktop: 3 columns
   - Large Desktop: 3 columns (max)
2. **List View Adaptation**:
   - Mobile: Stacked layout
   - Desktop: Horizontal layout

### Performance Optimizations
1. **Image Loading**: Implement lazy loading for property images
2. **Virtual Scrolling**: Consider for large property lists
3. **Caching**: Cache view preferences and property data
4. **Bundle Optimization**: Code splitting for view components

## Migration Strategy

### Phase 1: Layout Components
- Create Header and Footer components
- Update RootLayout to include new components
- Test navigation consistency

### Phase 2: View Management
- Implement view toggle functionality
- Create grid and list view components
- Add session persistence

### Phase 3: Data Enhancement
- Expand property database to 50-100 entries
- Implement realistic data generation
- Update existing property displays

### Phase 4: Polish and Optimization
- Performance optimization
- Responsive design refinement
- Error handling improvements