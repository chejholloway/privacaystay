"use client";

/**
 * Query Error Boundary Components
 * Provides user-friendly error handling for TanStack Query errors
 */

import React from "react";
import {
  QueryErrorResetBoundary,
  useQueryErrorResetBoundary,
} from "@tanstack/react-query";
import { AlertTriangle, RefreshCw, Home, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface QueryError extends Error {
  status?: number;
  statusText?: string;
}

interface ErrorFallbackProps {
  error: QueryError;
  resetErrorBoundary: () => void;
}

/**
 * Generic error fallback component
 */
function ErrorFallback({ error, resetErrorBoundary }: ErrorFallbackProps) {
  const { reset } = useQueryErrorResetBoundary();

  const handleReset = () => {
    reset();
    resetErrorBoundary();
  };

  // Determine error type and appropriate message
  const getErrorInfo = (error: QueryError) => {
    // Network errors
    if (error.name === "NetworkError" || !navigator.onLine) {
      return {
        title: "Connection Problem",
        message: "Please check your internet connection and try again.",
        icon: WifiOff,
        variant: "destructive" as const,
      };
    }

    // Server errors (5xx)
    if (error.status && error.status >= 500) {
      return {
        title: "Server Error",
        message:
          "Our servers are experiencing issues. Please try again in a few moments.",
        icon: AlertTriangle,
        variant: "destructive" as const,
      };
    }

    // Authentication errors (401)
    if (error.status === 401) {
      return {
        title: "Authentication Required",
        message: "Please log in to access this content.",
        icon: AlertTriangle,
        variant: "destructive" as const,
      };
    }

    // Not found errors (404)
    if (error.status === 404) {
      return {
        title: "Content Not Found",
        message: "The requested content could not be found.",
        icon: AlertTriangle,
        variant: "destructive" as const,
      };
    }

    // Rate limiting (429)
    if (error.status === 429) {
      return {
        title: "Too Many Requests",
        message: "Please wait a moment before trying again.",
        icon: AlertTriangle,
        variant: "destructive" as const,
      };
    }

    // Generic error
    return {
      title: "Something Went Wrong",
      message: "An unexpected error occurred. Please try again.",
      icon: AlertTriangle,
      variant: "destructive" as const,
    };
  };

  const errorInfo = getErrorInfo(error);
  const Icon = errorInfo.icon;

  return (
    <div className="flex flex-col items-center justify-center min-h-[200px] p-6">
      <Alert className="max-w-md">
        <Icon className="h-4 w-4" />
        <div className="ml-2">
          <h4 className="font-semibold">{errorInfo.title}</h4>
          <AlertDescription className="mt-2">
            {errorInfo.message}
          </AlertDescription>
        </div>

        <div className="flex gap-2 mt-4">
          <Button onClick={handleReset} size="sm" variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>

          {error.status === 404 && (
            <Button
              onClick={() => (window.location.href = "/")}
              size="sm"
              variant="outline"
            >
              <Home className="h-4 w-4 mr-2" />
              Go Home
            </Button>
          )}
        </div>
      </Alert>

      {process.env.NODE_ENV === "development" && (
        <details className="mt-4 max-w-md">
          <summary className="cursor-pointer text-sm text-muted-foreground">
            Error Details (Development)
          </summary>
          <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-auto">
            {error.stack}
          </pre>
        </details>
      )}
    </div>
  );
}

/**
 * Compact error fallback for inline errors
 */
function CompactErrorFallback({
  error,
  resetErrorBoundary,
}: ErrorFallbackProps) {
  const { reset } = useQueryErrorResetBoundary();

  const handleReset = () => {
    reset();
    resetErrorBoundary();
  };

  return (
    <div className="flex items-center justify-center p-4 text-center">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {error.status === 404 ? "Content not found" : "Failed to load data"}
        </p>
        <Button onClick={handleReset} size="sm" variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    </div>
  );
}

/**
 * Network status indicator
 */
function NetworkStatus() {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-destructive text-destructive-foreground p-2 text-center text-sm">
      <WifiOff className="inline h-4 w-4 mr-2" />
      You&apos;re offline. Some features may not work properly.
    </div>
  );
}

/**
 * Simple Error Boundary Class Component
 */
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class SimpleErrorBoundary extends React.Component<
  {
    children: React.ReactNode;
    fallback: React.ComponentType<ErrorFallbackProps>;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
    onReset?: () => void;
  },
  ErrorBoundaryState
> {
  constructor(props: {
    children: React.ReactNode;
    fallback: React.ComponentType<ErrorFallbackProps>;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
    onReset?: () => void;
  }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const FallbackComponent = this.props.fallback;
      return (
        <FallbackComponent
          error={this.state.error as QueryError}
          resetErrorBoundary={() => {
            this.setState({ hasError: false, error: undefined });
            this.props.onReset?.();
          }}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * Main Query Error Boundary component
 */
interface QueryErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<ErrorFallbackProps>;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

export function QueryErrorBoundary({
  children,
  fallback: FallbackComponent = ErrorFallback,
  onError,
}: QueryErrorBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <SimpleErrorBoundary
          fallback={FallbackComponent}
          onReset={reset}
          onError={onError}
        >
          {children}
        </SimpleErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

/**
 * Compact Query Error Boundary for inline use
 */
export function CompactQueryErrorBoundary({
  children,
  onError,
}: Omit<QueryErrorBoundaryProps, "fallback">) {
  return (
    <QueryErrorBoundary fallback={CompactErrorFallback} onError={onError}>
      {children}
    </QueryErrorBoundary>
  );
}

/**
 * Query Error Boundary with Network Status
 */
export function QueryErrorBoundaryWithNetwork({
  children,
  ...props
}: QueryErrorBoundaryProps) {
  return (
    <>
      <NetworkStatus />
      <QueryErrorBoundary {...props}>{children}</QueryErrorBoundary>
    </>
  );
}

/**
 * Hook for manual error boundary reset
 */
export function useErrorBoundaryReset() {
  const { reset } = useQueryErrorResetBoundary();
  return reset;
}

/**
 * Property Search Error Boundary - specialized for property search errors
 */
export function PropertySearchErrorBoundary({
  children,
  onError,
}: Omit<QueryErrorBoundaryProps, "fallback">) {
  return (
    <QueryErrorBoundary fallback={ErrorFallback} onError={onError}>
      {children}
    </QueryErrorBoundary>
  );
}

/**
 * Pagination Error Boundary - specialized for pagination errors
 */
export function PaginationErrorBoundary({
  children,
  onError,
}: Omit<QueryErrorBoundaryProps, "fallback">) {
  return (
    <QueryErrorBoundary fallback={CompactErrorFallback} onError={onError}>
      {children}
    </QueryErrorBoundary>
  );
}

/**
 * Error logging utility
 */
export function logQueryError(error: Error, errorInfo?: React.ErrorInfo) {
  // In development, log to console
  if (process.env.NODE_ENV === "development") {
    // eslint-disable-next-line no-console
    console.error("Query Error:", error);
    if (errorInfo) {
      // eslint-disable-next-line no-console
      console.error("Error Info:", errorInfo);
    }
  }

  // In production, send to error tracking service
  if (process.env.NODE_ENV === "production") {
    // TODO: Integrate with error tracking service (e.g., Sentry)
    // Example: Sentry.captureException(error, { extra: errorInfo });
  }
}
