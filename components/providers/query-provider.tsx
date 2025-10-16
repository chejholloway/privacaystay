"use client";

/**
 * TanStack Query Provider with DevTools
 * Provides QueryClient context and development tools
 */

import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { getQueryClient } from "@/lib/query-client";
import {
  QueryErrorBoundaryWithNetwork,
  logQueryError,
} from "@/components/query-error-boundary";

interface QueryProviderProps {
  children: React.ReactNode;
}

/**
 * Main Query Provider component
 */
export function QueryProvider({ children }: QueryProviderProps) {
  // Create a stable QueryClient instance
  const [queryClient] = React.useState(() => getQueryClient());

  // Set up global error handling
  React.useEffect(() => {
    // Global query error handler
    queryClient.getQueryCache().config.onError = (error, query) => {
      logQueryError(
        error as Error,
        {
          componentStack: `Query: ${JSON.stringify(query.queryKey)}`,
        } as React.ErrorInfo
      );
    };

    // Global mutation error handler
    queryClient.getMutationCache().config.onError = (
      error,
      variables,
      context,
      mutation
    ) => {
      logQueryError(
        error as Error,
        {
          componentStack: `Mutation: ${mutation.options.mutationKey || "unknown"}`,
        } as React.ErrorInfo
      );
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <QueryErrorBoundaryWithNetwork onError={logQueryError}>
        {children}
      </QueryErrorBoundaryWithNetwork>

      {/* DevTools - only in development */}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools
          initialIsOpen={false}
          buttonPosition="bottom-left"
          position="bottom"
        />
      )}
    </QueryClientProvider>
  );
}

/**
 * Hook to access QueryClient
 */
export function useQueryClient() {
  const client = React.useContext(
    QueryClientProvider as React.Context<unknown>
  );
  if (!client) {
    throw new Error("useQueryClient must be used within a QueryProvider");
  }
  return client;
}
