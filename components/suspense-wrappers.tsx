"use client";

import { Suspense } from "react";
import { PaginatedPropertyGrid } from "./paginated-property-grid";
import { SearchFilters } from "@/types";

interface SuspensePaginatedPropertyGridProps {
  filters: SearchFilters;
  pageSize?: number;
  onFiltersChange?: (filters: SearchFilters) => void;
  className?: string;
}

export function SuspensePaginatedPropertyGrid(
  props: SuspensePaginatedPropertyGridProps
) {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-slate-200 h-48 w-full rounded-lg mb-4" />
              <div className="space-y-2">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
                <div className="h-4 bg-slate-200 rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      }
    >
      <PaginatedPropertyGrid {...props} />
    </Suspense>
  );
}
