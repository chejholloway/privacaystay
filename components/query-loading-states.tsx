"use client";

import React from "react";
import { Loader2, Search, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  message?: string;
}

interface PropertyGridSkeletonProps {
  count?: number;
  className?: string;
}

interface PaginationLoadingProps {
  currentPage: number;
  className?: string;
}

// Generic loading spinner
export function QueryLoadingSpinner({
  className,
  size = "md",
  message,
}: LoadingStateProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
  };

  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div className="flex flex-col items-center space-y-2">
        <Loader2
          className={cn("animate-spin text-primary", sizeClasses[size])}
        />
        {message && (
          <p className="text-sm text-slate-500 animate-pulse">{message}</p>
        )}
      </div>
    </div>
  );
}

// Property grid skeleton loader
export function PropertyGridSkeleton({
  count = 9,
  className,
}: PropertyGridSkeletonProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
        className
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <CardContent className="p-0">
            <div className="animate-pulse">
              {/* Image skeleton */}
              <div className="bg-slate-200 h-48 w-full" />

              {/* Content skeleton */}
              <div className="p-4 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
                <div className="flex space-x-4">
                  <div className="h-3 bg-slate-200 rounded w-12" />
                  <div className="h-3 bg-slate-200 rounded w-12" />
                  <div className="h-3 bg-slate-200 rounded w-12" />
                </div>
                <div className="h-4 bg-slate-200 rounded w-1/4" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Search loading state
export function SearchLoadingState({ className, message }: LoadingStateProps) {
  return (
    <div className={cn("text-center py-12", className)}>
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
          <Search className="w-8 h-8 text-blue-600 animate-pulse" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          Searching Properties
        </h3>
        <p className="text-slate-500 mb-4">
          {message || "Finding the perfect properties for you..."}
        </p>
        <div className="flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      </div>
    </div>
  );
}

// Pagination loading overlay
export function PaginationLoadingOverlay({
  currentPage,
  className,
}: PaginationLoadingProps) {
  return (
    <div
      className={cn(
        "absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center",
        className
      )}
    >
      <div className="bg-white rounded-lg shadow-lg p-4 flex items-center space-x-3">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        <span className="text-sm font-medium">
          Loading page {currentPage}...
        </span>
      </div>
    </div>
  );
}

// Inline loading state for page transitions
export function PageTransitionLoader({
  currentPage,
  className,
}: PaginationLoadingProps) {
  return (
    <div className={cn("flex items-center justify-center py-4", className)}>
      <div className="flex items-center space-x-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading page {currentPage}...</span>
      </div>
    </div>
  );
}

// Prefetch loading indicator (subtle)
export function PrefetchLoadingIndicator({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={cn("fixed bottom-4 right-4 z-50", className)}>
      <div className="bg-white rounded-full shadow-lg p-2 border">
        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      </div>
    </div>
  );
}

// Background refetch indicator
export function BackgroundRefetchIndicator({
  className,
  onCancel,
}: {
  className?: string;
  onCancel?: () => void;
}) {
  return (
    <div className={cn("fixed top-4 right-4 z-50", className)}>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 shadow-lg">
        <div className="flex items-center space-x-3">
          <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
          <span className="text-sm text-blue-800">Updating results...</span>
          {onCancel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              className="h-6 w-6 p-0 text-blue-600 hover:text-blue-800"
            >
              ×
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Stale data indicator
export function StaleDataIndicator({
  className,
  onRefresh,
}: {
  className?: string;
  onRefresh?: () => void;
}) {
  return (
    <div
      className={cn(
        "bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
          <span className="text-sm text-yellow-800">Data may be outdated</span>
        </div>
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="text-yellow-800 border-yellow-300 hover:bg-yellow-100"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>
        )}
      </div>
    </div>
  );
}

// Loading state for initial page load
export function InitialLoadingState({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "min-h-[400px] flex items-center justify-center",
        className
      )}
    >
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          Loading Properties
        </h3>
        <p className="text-slate-500">
          Please wait while we fetch the latest listings...
        </p>
      </div>
    </div>
  );
}

// Compact loading state for smaller components
export function CompactLoadingState({
  message = "Loading...",
  className,
}: LoadingStateProps) {
  return (
    <div className={cn("flex items-center justify-center py-8", className)}>
      <div className="flex items-center space-x-2">
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        <span className="text-sm text-slate-500">{message}</span>
      </div>
    </div>
  );
}

// Loading state with retry option
export function LoadingWithRetry({
  message = "Loading...",
  onRetry,
  className,
}: LoadingStateProps & { onRetry?: () => void }) {
  return (
    <div className={cn("text-center py-8", className)}>
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <p className="text-sm text-slate-500">{message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3 w-3 mr-1" />
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}
