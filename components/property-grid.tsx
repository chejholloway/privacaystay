import { Property } from "@/types";
import { PropertyCardGrid } from "./property-card-grid";
import { PropertyListErrorBoundary } from "./error-boundary";

interface PropertyGridProps {
  properties: Property[];
  loading?: boolean;
  className?: string;
  pageSize?: number;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export function PropertyGrid({
  properties,
  loading = false,
  className = "",
  pageSize = 9,
  hasMore = false,
  onLoadMore,
}: PropertyGridProps) {
  if (loading && properties.length === 0) {
    return (
      <div
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}
      >
        {[...Array(pageSize)].map((_, i) => (
          <div key={i} className="animate-pulse">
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
        ))}
      </div>
    );
  }

  if (properties.length === 0 && !loading) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No properties found
          </h3>
          <p className="text-slate-500">
            No properties match your current search criteria. Try adjusting your
            filters or search terms.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {properties.map((property, index) => (
          <PropertyListErrorBoundary key={property.id}>
            <PropertyCardGrid
              property={property}
              priority={index < 6}
              index={index}
            />
          </PropertyListErrorBoundary>
        ))}
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {[...Array(pageSize)].map((_, i) => (
            <div key={`loading-${i}`} className="animate-pulse">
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
          ))}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center mt-8">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {loading ? "Loading..." : "Load More Properties"}
          </button>
        </div>
      )}
    </div>
  );
}
