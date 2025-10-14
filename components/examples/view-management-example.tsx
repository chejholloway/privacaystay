'use client';

import { ViewToggle } from '@/components/view-toggle';
import { useViewPreference } from '@/hooks/use-view-preference';
import { useViewToggle } from '@/hooks/use-view-toggle';
import { ViewProvider, useViewContext } from '@/contexts/view-context';

// Example 1: Using the useViewPreference hook directly
export function BasicViewExample() {
  const { currentView, setViewPreference, isLoaded } = useViewPreference('grid');

  if (!isLoaded) {
    return <div>Loading view preference...</div>;
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Basic View Example</h3>
      <ViewToggle
        currentView={currentView}
        onViewChange={setViewPreference}
      />
      <div className="p-4 border rounded">
        Current view: <strong>{currentView}</strong>
      </div>
    </div>
  );
}

// Example 2: Using the simpler useViewToggle hook
export function SimpleViewExample() {
  const { currentView, setView, toggleView, isGridView } = useViewToggle({
    defaultView: 'list',
    persistPreference: true
  });

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Simple View Example</h3>
      <div className="flex space-x-2">
        <ViewToggle
          currentView={currentView}
          onViewChange={setView}
        />
        <button
          onClick={toggleView}
          className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
        >
          Toggle View
        </button>
      </div>
      <div className="p-4 border rounded">
        <p>Current view: <strong>{currentView}</strong></p>
        <p>Is grid view: <strong>{isGridView ? 'Yes' : 'No'}</strong></p>
      </div>
    </div>
  );
}

// Example 3: Using the context (child component)
function ContextChildExample() {
  const { currentView, setViewPreference } = useViewContext();

  return (
    <div className="p-4 border rounded">
      <p>View from context: <strong>{currentView}</strong></p>
      <ViewToggle
        currentView={currentView}
        onViewChange={setViewPreference}
        className="mt-2"
      />
    </div>
  );
}

// Example 3: Using the context (parent component)
export function ContextViewExample() {
  return (
    <ViewProvider defaultView="grid">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Context View Example</h3>
        <p className="text-sm text-gray-600">
          This example shows how to share view state across components using context.
        </p>
        <ContextChildExample />
      </div>
    </ViewProvider>
  );
}

// Example 4: Complete example with all features
export function CompleteViewExample() {
  return (
    <div className="space-y-8 p-6">
      <h2 className="text-2xl font-bold">View Management Examples</h2>
      
      <BasicViewExample />
      <SimpleViewExample />
      <ContextViewExample />
      
      <div className="mt-8 p-4 bg-gray-50 rounded">
        <h4 className="font-semibold mb-2">Usage Notes:</h4>
        <ul className="text-sm space-y-1 text-gray-600">
          <li>• View preferences are automatically saved to session storage</li>
          <li>• Use useViewPreference for full control with loading states</li>
          <li>• Use useViewToggle for simpler scenarios</li>
          <li>• Use ViewProvider/useViewContext for sharing state across components</li>
          <li>• All hooks handle server-side rendering gracefully</li>
        </ul>
      </div>
    </div>
  );
}