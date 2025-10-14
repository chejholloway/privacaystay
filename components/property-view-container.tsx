'use client';

import { ViewToggle, ViewType } from '@/components/view-toggle';
import { useViewPreference } from '@/hooks/use-view-preference';
import { Property } from '@/types';
import { PropertyGrid } from '@/components/property-grid';
import { PropertyList } from '@/components/property-list';
import { cn } from '@/lib/utils';

interface PropertyViewContainerProps {
  properties: Property[];
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  className?: string;
  defaultView?: ViewType;
}

export function PropertyViewContainer({
  properties,
  loading = false,
  onLoadMore,
  hasMore = false,
  className,
  defaultView = 'grid'
}: PropertyViewContainerProps) {
  const { currentView, setViewPreference, isLoaded } = useViewPreference(defaultView);

  // Prevent hydration mismatch by not rendering until loaded
  if (!isLoaded) {
    return (
      <div className={cn("space-y-6", className)}>
        <div className="flex justify-between items-center">
          <div className="h-8 w-32 bg-slate-200 animate-pulse rounded" />
          <div className="h-8 w-24 bg-slate-200 animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-slate-200 h-48 rounded-t-lg"></div>
              <div className="bg-white p-4 rounded-b-lg space-y-3 border border-t-0">
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header with view toggle */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-semibold text-slate-900">
            Properties
          </h2>
          <span className="text-sm text-slate-500">
            {properties.length} {properties.length === 1 ? 'property' : 'properties'}
          </span>
        </div>
        
        <ViewToggle
          currentView={currentView}
          onViewChange={setViewPreference}
        />
      </div>

      {/* Property display based on current view */}
      {currentView === 'grid' ? (
        <PropertyGrid
          properties={properties}
          loading={loading}
          onLoadMore={onLoadMore}
          hasMore={hasMore}
        />
      ) : (
        <PropertyList
          properties={properties}
          loading={loading}
          onLoadMore={onLoadMore}
          hasMore={hasMore}
        />
      )}
    </div>
  );
}