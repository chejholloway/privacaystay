# View Management System

This document describes the view management system for toggling between grid and list views with persistent preferences.

## Overview

The view management system provides multiple ways to handle view state:

1. **useViewPreference** - Full-featured hook with session storage and loading states
2. **useViewToggle** - Simpler hook for basic toggle functionality
3. **ViewContext** - Context-based state sharing across components
4. **viewUtils** - Utility functions for direct session storage manipulation

## Components

### ViewToggle

The main UI component for switching between grid and list views.

```tsx
import { ViewToggle } from '@/components/view-toggle';

<ViewToggle
  currentView={currentView}
  onViewChange={setViewPreference}
  className="optional-custom-class"
/>
```

### PropertyViewContainer

A complete container component that combines view toggle with property display.

```tsx
import { PropertyViewContainer } from '@/components/property-view-container';

<PropertyViewContainer
  properties={properties}
  loading={loading}
  onLoadMore={handleLoadMore}
  hasMore={hasMore}
  defaultView="grid"
/>
```

## Hooks

### useViewPreference

The most comprehensive hook with session storage persistence and loading states.

```tsx
import { useViewPreference } from '@/hooks/use-view-preference';

function MyComponent() {
  const { currentView, setViewPreference, isLoaded } = useViewPreference('grid');

  if (!isLoaded) {
    return <div>Loading...</div>;
  }

  return (
    <ViewToggle
      currentView={currentView}
      onViewChange={setViewPreference}
    />
  );
}
```

**Features:**
- Session storage persistence
- Loading state management
- Server-side rendering safe
- Error handling for storage failures

### useViewToggle

A simpler hook for basic view toggle functionality.

```tsx
import { useViewToggle } from '@/hooks/use-view-toggle';

function MyComponent() {
  const { 
    currentView, 
    setView, 
    toggleView, 
    isGridView, 
    isListView 
  } = useViewToggle({
    defaultView: 'grid',
    persistPreference: true
  });

  return (
    <div>
      <ViewToggle currentView={currentView} onViewChange={setView} />
      <button onClick={toggleView}>Toggle View</button>
    </div>
  );
}
```

**Features:**
- Optional persistence
- Toggle functionality
- Boolean helpers (isGridView, isListView)
- Lighter weight than useViewPreference

## Context

### ViewProvider & useViewContext

For sharing view state across multiple components.

```tsx
import { ViewProvider, useViewContext } from '@/contexts/view-context';

function App() {
  return (
    <ViewProvider defaultView="grid">
      <Header />
      <PropertyList />
    </ViewProvider>
  );
}

function Header() {
  const { currentView, setViewPreference } = useViewContext();
  
  return (
    <ViewToggle
      currentView={currentView}
      onViewChange={setViewPreference}
    />
  );
}
```

### useView (Flexible Hook)

A hook that works with or without context.

```tsx
import { useView } from '@/contexts/view-context';

function MyComponent() {
  // Works inside ViewProvider or standalone
  const { currentView, setViewPreference } = useView('grid');
  
  return <ViewToggle currentView={currentView} onViewChange={setViewPreference} />;
}
```

## Utilities

### viewUtils

Direct utility functions for session storage manipulation.

```tsx
import { viewUtils } from '@/lib/view-utils';

// Get saved preference
const saved = viewUtils.getViewPreference(); // 'grid' | 'list' | null

// Save preference
viewUtils.saveViewPreference('list');

// Get with fallback
const view = viewUtils.getViewPreferenceWithFallback('grid');

// Clear preference
viewUtils.clearViewPreference();
```

### getInitialViewPreference

Server-safe function for getting initial view preference.

```tsx
import { getInitialViewPreference } from '@/lib/view-utils';

// Safe for server-side rendering
const initialView = getInitialViewPreference('grid');
```

## Best Practices

### 1. Choose the Right Hook

- **useViewPreference**: When you need loading states and full control
- **useViewToggle**: For simple scenarios without loading states
- **useViewContext**: When sharing state across multiple components

### 2. Handle Loading States

Always handle the loading state when using `useViewPreference` to prevent hydration mismatches:

```tsx
const { currentView, setViewPreference, isLoaded } = useViewPreference();

if (!isLoaded) {
  return <LoadingSkeleton />;
}
```

### 3. Server-Side Rendering

All hooks and utilities are designed to work with SSR. The system will:
- Return default values on the server
- Load saved preferences on the client
- Handle hydration gracefully

### 4. Error Handling

The system handles storage errors gracefully:
- Falls back to default values when storage fails
- Logs warnings for debugging
- Continues to function without persistence

## Session Storage

The system uses the key `'property-view-preference'` in session storage to persist user preferences. Session storage is used instead of localStorage to:
- Respect user privacy (cleared when tab closes)
- Avoid conflicts between different browser tabs
- Provide a fresh start for each session

## TypeScript Support

All components and hooks are fully typed:

```tsx
type ViewType = 'grid' | 'list';

interface ViewToggleProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  className?: string;
}
```

## Testing

The system includes comprehensive tests for:
- Hook functionality
- Session storage persistence
- Error handling
- Server-side rendering compatibility

Run tests with:
```bash
npm test src/test/hooks/use-view-preference.test.tsx
npm test src/test/lib/view-utils.test.ts
```