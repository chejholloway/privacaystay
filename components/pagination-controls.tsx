// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
"use client";

import React, { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  loading?: boolean;
  className?: string;
  onNextPageHover?: () => void;
  onPreviousPageHover?: () => void;
  onPageNumberHover?: (page: number) => void;
}

export function PaginationControls({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  loading = false,
  className,
  onNextPageHover,
  onPreviousPageHover,
  onPageNumberHover,
}: PaginationControlsProps) {
  const announcementRef = useRef<HTMLDivElement>(null);
  const previousPageRef = useRef(currentPage);

  // Generate page numbers to display
  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 7; // Show up to 7 page numbers

    if (totalPages <= maxVisiblePages) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show abbreviated page numbers with ellipsis
      if (currentPage <= 4) {
        // Show first 5 pages + ellipsis + last page
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        // Show first page + ellipsis + last 5 pages
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // Show first page + ellipsis + current-1, current, current+1 + ellipsis + last page
        pages.push(1);
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const pageNumbers = generatePageNumbers();

  // Calculate showing range
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent, page: number) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPageChange(page);
    }
  };

  // Enhanced keyboard navigation for pagination
  const handlePaginationKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        if (currentPage > 1) {
          onPageChange(currentPage - 1);
        }
        break;
      case "ArrowRight":
        event.preventDefault();
        if (currentPage < totalPages) {
          onPageChange(currentPage + 1);
        }
        break;
      case "Home":
        event.preventDefault();
        onPageChange(1);
        break;
      case "End":
        event.preventDefault();
        onPageChange(totalPages);
        break;
    }
  };

  // Announce page changes to screen readers
  useEffect(() => {
    if (previousPageRef.current !== currentPage && announcementRef.current) {
      const announcement = loading
        ? `Loading page ${currentPage} of ${totalPages}`
        : `Page ${currentPage} of ${totalPages} loaded. Showing ${startItem} to ${endItem} of ${totalCount} properties.`;

      announcementRef.current.textContent = announcement;
      previousPageRef.current = currentPage;
    }
  }, [currentPage, totalPages, totalCount, startItem, endItem, loading]);

  return (
    <div className={cn("flex flex-col items-center gap-4 py-6", className)}>
      {/* Screen reader announcements */}
      <div
        ref={announcementRef}
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
        role="status"
      />

      {/* Results Information */}
      <div
        className="text-sm text-muted-foreground text-center"
        aria-label={`Page ${currentPage} of ${totalPages}. Showing ${startItem} to ${endItem} of ${totalCount} ${totalCount === 1 ? "property" : "properties"}`}
      >
        <span className="block sm:inline">
          Page {currentPage} of {totalPages}
        </span>
        <span className="hidden sm:inline mx-2">•</span>
        <span className="block sm:inline">
          Showing {startItem}-{endItem} of {totalCount}{" "}
          {totalCount === 1 ? "property" : "properties"}
        </span>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <nav
          role="navigation"
          aria-label="Property listing pagination"
          className="flex items-center gap-1"
          onKeyDown={handlePaginationKeyDown}
          tabIndex={-1}
        >
          {/* Previous Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1 || loading}
            aria-label={`Go to previous page${currentPage > 1 ? `, page ${currentPage - 1}` : ""}`}
            aria-describedby="pagination-help"
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px]"
            onMouseEnter={onPreviousPageHover}
            onFocus={onPreviousPageHover}
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="sr-only">Previous page</span>
          </Button>

          {/* Page Numbers */}
          <div className="flex items-center gap-1">
            {pageNumbers.map((page, index) => {
              if (page === "...") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    className="px-2 py-1 text-muted-foreground"
                    aria-hidden="true"
                  >
                    ...
                  </span>
                );
              }

              const pageNumber = page as number;
              const isCurrentPage = pageNumber === currentPage;

              return (
                <Button
                  key={pageNumber}
                  variant={isCurrentPage ? "default" : "outline"}
                  size="sm"
                  onClick={() => onPageChange(pageNumber)}
                  disabled={loading}
                  aria-label={
                    isCurrentPage
                      ? `Current page, page ${pageNumber}`
                      : `Go to page ${pageNumber}`
                  }
                  aria-current={isCurrentPage ? "page" : undefined}
                  aria-describedby="pagination-help"
                  onKeyDown={(e) => handleKeyDown(e, pageNumber)}
                  onMouseEnter={() => onPageNumberHover?.(pageNumber)}
                  onFocus={() => onPageNumberHover?.(pageNumber)}
                  className={cn(
                    "min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px]",
                    isCurrentPage && "font-semibold"
                  )}
                >
                  {pageNumber}
                </Button>
              );
            })}
          </div>

          {/* Next Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages || loading}
            aria-label={`Go to next page${currentPage < totalPages ? `, page ${currentPage + 1}` : ""}`}
            aria-describedby="pagination-help"
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px]"
            onMouseEnter={onNextPageHover}
            onFocus={onNextPageHover}
          >
            <ChevronRight className="h-4 w-4" />
            <span className="sr-only">Next page</span>
          </Button>
        </nav>
      )}

      {/* Hidden help text for screen readers */}
      <div id="pagination-help" className="sr-only">
        Use arrow keys to navigate between pages. Press Home to go to first
        page, End to go to last page.
      </div>
    </div>
  );
}
