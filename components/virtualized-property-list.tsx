'use client';

import { useMemo, useCallback, useState, useEffect } from 'react';
import { Property } from '@/types';
import { PropertyCardGrid } from './property-card-grid';
import { PropertyCardList } from './property-card-list';
import { PropertyListErrorBoundary } from './error-boundary';
import { usePropertyMemoization, useThrottle, createIntersectionObserver } from '@/lib/performance-utils';

interface VirtualizedPropertyListProps {
  properties: Property[];
  viewType: 'grid' | 'list';
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  className?: string;
  itemsPerPage?: number;
}

export function VirtualizedPropertyList({
  properties,
  viewType,
  loading = false,
  onLoadMore,
  hasMore = false,
  className = '',
  itemsPerPage = 20,
}: VirtualizedPropertyListProps) {
  const [visibleItems, setVisibleItems] = useState(itemsPerPage);
  const [isClient, setIsClient] = useState(false);
  
  // Memoize properties for better performance
  const memoizedProperties = usePropertyMemoization(properties);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Memoize visible properties to prevent unnecessary re-renders
  const visibleProperties = useMemo(() => {
    return memoizedProperties.slice(0, visibleItems);
  }, [memoizedProperties, visibleItems]);

  // Throttle the load more handler to prevent excessive calls
  const handleLoadMore = useThrottle(useCallback(() => {
    if (visibleItems < memoizedProperties.length) {
      // Show more items from current properties
      setVisibleItems(prev => Math.min(prev + itemsPerPage, memoizedProperties.length));
    } else if (hasMore && onLoadMore) {
      // Load more properties from server
      onLoadMore();
    }
  }, [visibleItems, memoizedProperties.length, hasMore, onLoadMore, itemsPerPage]), 100);

  // Check if we should show the load more button
  const shouldShowLoadMore = visibleItems < memoizedProperties.length || hasMore;

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (!isClient) return;

    const observer = createIntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && shouldShowLoadMore && !loading) {
          handleLoadMore();
        }
      },
      {
        rootMargin: '100px',
        threshold: 0.1,
      }
    );

    const sentinel = document.getElementById('load-more-sentinel');
    if (sentinel) {
      observer.observe(sentinel);
    }

    return () => observer.disconnect();
  }, [isClient, shouldShowLoadMore, loading, handleLoadMore]);

  // Memoized property cards to prevent unnecessary re-renders
  const PropertyCard = useCallback(({ property, index }: { property: Property; index: number }) => {
    const priority = index < (viewType === 'grid' ? 6 : 3);
    
    return (
      <PropertyListErrorBoundary key={property.id}>
        {viewType === 'grid' ? (
          <PropertyCardGrid property={property} priority={priority} />
        ) : (
          <PropertyCardList property={property} priority={priority} />
        )}
      </PropertyListErrorBoundary>
    );
  }, [viewType]);

  if (loading && properties.length === 0) {
    return (
      <div className={className}>
        {viewType === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, i) => (
              <PropertyLoadingSkeleton key={i} type="grid" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {[...Array(5)].map((_, i) => (
              <PropertyLoadingSkeleton key={i} type="list" />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (properties.length === 0 && !loading) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No properties found</h3>
          <p className="text-slate-500">Try adjusting your search criteria or filters to find more properties.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {viewType === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProperties.map((property, index) => (
            <PropertyCard key={property.id} property={property} index={index} />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleProperties.map((property, index) => (
            <PropertyCard key={property.id} property={property} index={index} />
          ))}
        </div>
      )}

      {/* Infinite scroll sentinel */}
      {shouldShowLoadMore && (
        <div id="load-more-sentinel" className="h-4 mt-8" />
      )}

      {/* Loading more indicator */}
      {loading && properties.length > 0 && (
        <div className="mt-6">
          {viewType === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <PropertyLoadingSkeleton key={`loading-${i}`} type="grid" />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {[...Array(2)].map((_, i) => (
                <PropertyLoadingSkeleton key={`loading-${i}`} type="list" />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Memoized loading skeleton component
const PropertyLoadingSkeleton = ({ type }: { type: 'grid' | 'list' }) => {
  if (type === 'grid') {
    return (
      <div className="animate-pulse">
        <div className="bg-slate-200 h-48 rounded-t-lg"></div>
        <div className="bg-white p-4 rounded-b-lg space-y-3 border border-t-0">
          <div className="h-4 bg-slate-200 rounded w-3/4"></div>
          <div className="h-3 bg-slate-200 rounded w-1/2"></div>
          <div className="flex space-x-4">
            <div className="h-3 bg-slate-200 rounded w-12"></div>
            <div className="h-3 bg-slate-200 rounded w-12"></div>
            <div className="h-3 bg-slate-200 rounded w-12"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pulse">
      <div className="flex flex-col md:flex-row bg-white rounded-lg border overflow-hidden">
        <div className="w-full md:w-80 h-64 md:h-48 bg-slate-200"></div>
        <div className="flex-1 p-6 space-y-4">
          <div className="flex justify-between">
            <div className="space-y-2 flex-1">
              <div className="h-6 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded w-1/2"></div>
            </div>
            <div className="space-y-2">
              <div className="h-6 bg-slate-200 rounded w-20"></div>
              <div className="h-4 bg-slate-200 rounded w-16"></div>
            </div>
          </div>
          <div className="h-4 bg-slate-200 rounded w-full"></div>
          <div className="h-4 bg-slate-200 rounded w-2/3"></div>
          <div className="flex space-x-4">
            <div className="h-4 bg-slate-200 rounded w-16"></div>
            <div className="h-4 bg-slate-200 rounded w-16"></div>
            <div className="h-4 bg-slate-200 rounded w-16"></div>
          </div>
        </div>
      </div>
    </div>
  );
};