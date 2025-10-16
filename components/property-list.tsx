import { Property } from "@/types";
import { PropertyCardList } from "./property-card-list";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { PropertyListErrorBoundary } from "./error-boundary";

interface PropertyListProps {
  properties: Property[];
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  className?: string;
}

export function PropertyList({
  properties,
  loading = false,
  onLoadMore,
  hasMore = false,
  className = "",
}: PropertyListProps) {
  if (loading && properties.length === 0) {
    return (
      <div className={`space-y-6 ${className}`}>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse">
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
                <div className="flex space-x-2">
                  <div className="h-6 bg-slate-200 rounded w-16"></div>
                  <div className="h-6 bg-slate-200 rounded w-16"></div>
                  <div className="h-6 bg-slate-200 rounded w-16"></div>
                </div>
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
                d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No properties found
          </h3>
          <p className="text-slate-500">
            Try adjusting your search criteria or filters to find more
            properties.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="space-y-6">
        {properties.map((property, index) => (
          <PropertyListErrorBoundary key={property.id}>
            <PropertyCardList
              property={property}
              priority={index < 3} // Prioritize first 3 images for LCP
            />
          </PropertyListErrorBoundary>
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && onLoadMore && (
        <div className="flex justify-center mt-8">
          <Button
            onClick={onLoadMore}
            disabled={loading}
            variant="outline"
            size="lg"
            className="min-w-32"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              "Load More Properties"
            )}
          </Button>
        </div>
      )}

      {/* Loading More Indicator */}
      {loading && properties.length > 0 && (
        <div className="space-y-6 mt-6">
          {[...Array(2)].map((_, i) => (
            <div key={`loading-${i}`} className="animate-pulse">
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
          ))}
        </div>
      )}
    </div>
  );
}
