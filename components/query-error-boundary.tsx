'use client';

import React from 'react';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { AlertTriangle, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ErrorBoundary } from './error-boundary';

interface QueryErrorFallbackProps {
  error: Error;
  resetError: () => void;
  hasError: boolean;
}

interface QueryErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<QueryErrorFallbackProps>;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

// TanStack Query specific error types
class QueryError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string
  ) {
    super(message);
    this.name = 'QueryError';
  }
}

class NetworkError extends QueryError {
  constructor(message: string = 'Network connection failed') {
    super(message, 0, 'NETWORK_ERROR');
    this.name = 'NetworkError';
  }
}

class TimeoutError extends QueryError {
  constructor(message: string = 'Request timed out') {
    super(message, 408, 'TIMEOUT_ERROR');
    this.name = 'TimeoutError';
  }
}

// Enhanced error fallback for TanStack Query errors
function QueryErrorFallback({ error, resetError }: QueryErrorFallbackProps) {
  const isNetworkError = error instanceof NetworkError || 
    error.message.includes('fetch') || 
    error.message.includes('network') ||
    error.message.includes('Failed to fetch');
    
  const isTimeoutError = error instanceof TimeoutError ||
    error.message.includes('timeout') ||
    error.message.includes('aborted');

  const is4xxError = error instanceof QueryError && 
    error.status && error.status >= 400 && error.status < 500;

  const is5xxError = error instanceof QueryError && 
    error.status && error.status >= 500;

  const getErrorIcon = () => {
    if (isNetworkError) return <WifiOff className="h-6 w-6 text-red-600" />;
    if (isTimeoutError) return <RefreshCw className="h-6 w-6 text-orange-600" />;
    return <AlertTriangle className="h-6 w-6 text-red-600" />;
  };

  const getErrorTitle = () => {
    if (isNetworkError) return 'Connection Problem';
    if (isTimeoutError) return 'Request Timed Out';
    if (is4xxError) return 'Invalid Request';
    if (is5xxError) return 'Server Error';
    return 'Something Went Wrong';
  };

  const getErrorMessage = () => {
    if (isNetworkError) {
      return 'Please check your internet connection and try again.';
    }
    if (isTimeoutError) {
      return 'The request took too long to complete. Please try again.';
    }
    if (is4xxError) {
      return 'There was a problem with your request. Please check your search criteria.';
    }
    if (is5xxError) {
      return 'Our servers are experiencing issues. Please try again in a moment.';
    }
    return 'An unexpected error occurred. Please try again.';
  };

  const getRetryDelay = () => {
    if (is5xxError) return 'Retrying in a moment...';
    return null;
  };

  return (
    <div className="flex items-center justify-center min-h-[200px] p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            {getErrorIcon()}
          </div>
          <CardTitle className="text-lg">{getErrorTitle()}</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-slate-600">
            {getErrorMessage()}
          </p>
          
          {getRetryDelay() && (
            <Alert>
              <AlertDescription className="text-center">
                {getRetryDelay()}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Button onClick={resetError} className="w-full">
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
            
            {isNetworkError && (
              <Button 
                variant="outline" 
                onClick={() => window.location.reload()} 
                className="w-full"
              >
                <Wifi className="mr-2 h-4 w-4" />
                Refresh Page
              </Button>
            )}
          </div>

          {process.env.NODE_ENV === 'development' && (
            <details className="text-left">
              <summary className="cursor-pointer text-sm font-medium text-slate-700 hover:text-slate-900">
                Error Details (Development)
              </summary>
              <pre className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded overflow-auto max-h-32">
                {error.message}
                {error.stack && `\n\n${error.stack}`}
              </pre>
            </details>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Property search specific error fallback
function PropertySearchErrorFallback({ error, resetError }: QueryErrorFallbackProps) {
  const isNetworkError = error.message.includes('fetch') || 
    error.message.includes('network');

  return (
    <div className="text-center py-12">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          {isNetworkError ? (
            <WifiOff className="w-8 h-8 text-red-600" />
          ) : (
            <AlertTriangle className="w-8 h-8 text-red-600" />
          )}
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          {isNetworkError ? 'Connection Problem' : 'Search Failed'}
        </h3>
        <p className="text-slate-500 mb-4">
          {isNetworkError 
            ? 'Please check your internet connection and try again.'
            : 'We couldn\'t complete your search. Please try again or adjust your criteria.'
          }
        </p>
        <div className="space-y-2">
          <Button onClick={resetError} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          {isNetworkError && (
            <Button 
              variant="ghost" 
              onClick={() => window.location.reload()}
              className="w-full"
            >
              Refresh Page
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Pagination specific error fallback (inline error for page transitions)
function PaginationErrorFallback({ error, resetError }: QueryErrorFallbackProps) {
  return (
    <Alert variant="destructive" className="mt-4">
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription className="flex items-center justify-between">
        <span>Failed to load page. {error.message}</span>
        <Button variant="outline" size="sm" onClick={resetError}>
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );
}

// Main QueryErrorBoundary component
export function QueryErrorBoundary({ 
  children, 
  fallback: Fallback = QueryErrorFallback,
  onError 
}: QueryErrorBoundaryProps) {
  const { reset } = useQueryErrorResetBoundary();

  return (
    <ErrorBoundary
      fallback={Fallback}
      onError={(error, errorInfo) => {
        // Reset TanStack Query error boundary
        reset();
        // Call custom error handler
        onError?.(error, errorInfo);
      }}
      resetOnPropsChange={true}
    >
      {children}
    </ErrorBoundary>
  );
}

// Specialized error boundaries for different contexts
export function PropertySearchErrorBoundary({ 
  children, 
  onError 
}: { 
  children: React.ReactNode; 
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}) {
  return (
    <QueryErrorBoundary fallback={PropertySearchErrorFallback} onError={onError}>
      {children}
    </QueryErrorBoundary>
  );
}

export function PaginationErrorBoundary({ 
  children, 
  onError 
}: { 
  children: React.ReactNode; 
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}) {
  return (
    <QueryErrorBoundary fallback={PaginationErrorFallback} onError={onError}>
      {children}
    </QueryErrorBoundary>
  );
}

// Export error types for use in API functions
export { QueryError, NetworkError, TimeoutError };
export { QueryErrorFallback, PropertySearchErrorFallback, PaginationErrorFallback };