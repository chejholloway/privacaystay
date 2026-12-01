"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryKeys } from "@/lib/query-keys";
import { Property, SearchFilters } from "@/types";

export interface OptimisticErrorContext {
  operation: "favorite" | "search" | "pagination";
  propertyId?: string;
  filters?: unknown;
  page?: number;
  previousData?: unknown;
}

interface FavoriteRollbackData {
  userId?: string;
  favorites?: unknown;
  wasFavorited?: boolean;
}

interface PaginatedSearchData {
  data?: Property[];
}

export function useOptimisticErrorHandling() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Generic rollback function for optimistic updates
  const rollbackOptimisticUpdate = useCallback(
    (context: OptimisticErrorContext) => {
      switch (context.operation) {
        case "favorite": {
          const previousData = context.previousData as
            | FavoriteRollbackData
            | undefined;
          if (context.propertyId && previousData) {
            // Rollback favorites list
            const userId = previousData.userId;
            if (userId) {
              queryClient.setQueryData(
                queryKeys.users.favorites(userId),
                previousData.favorites
              );
            }

            // Rollback search results
            queryClient
              .getQueryCache()
              .findAll({
                queryKey: queryKeys.paginatedProperties.lists(),
              })
              .forEach((query) => {
                const data = query.state.data as
                  | PaginatedSearchData
                  | undefined;
                if (data?.data) {
                  const updatedData = {
                    ...data,
                    data: data.data.map((property) =>
                      property.id === context.propertyId
                        ? {
                            ...property,
                            _isFavorited: previousData.wasFavorited,
                          }
                        : property
                    ),
                  };
                  queryClient.setQueryData(query.queryKey, updatedData);
                }
              });
          }
          break;
        }

        case "search":
          if (context.filters && context.previousData) {
            const queryKey = queryKeys.paginatedProperties.list(
              context.filters as SearchFilters,
              context.page || 1,
              9
            );
            queryClient.setQueryData(queryKey, context.previousData);
          }
          break;

        case "pagination":
          if (context.filters && context.page && context.previousData) {
            const queryKey = queryKeys.paginatedProperties.list(
              context.filters as SearchFilters,
              context.page,
              9
            );
            queryClient.setQueryData(queryKey, context.previousData);
          }
          break;
      }
    },
    [queryClient]
  );

  // Enhanced error handling with retry logic
  const handleOptimisticError = useCallback(
    (error: Error, context: OptimisticErrorContext, retryFn?: () => void) => {
      // Rollback the optimistic update
      rollbackOptimisticUpdate(context);

      // Determine error message based on operation
      let title = "Operation failed";
      let description = "Please try again";

      switch (context.operation) {
        case "favorite":
          title = "Favorites update failed";
          description = "Failed to update your favorites. Please try again.";
          break;
        case "search":
          title = "Search failed";
          description = "Failed to update search results. Please try again.";
          break;
        case "pagination":
          title = "Page load failed";
          description = "Failed to load the requested page. Please try again.";
          break;
      }

      // Show error toast
      toast({
        variant: "destructive",
        title,
        description: retryFn ? `${description} Click to retry.` : description,
      });

      // If retry function provided, log it for manual retry
      if (retryFn) {
        console.log("Retry function available:", retryFn);
      }

      // Log error for debugging
      console.error(`Optimistic ${context.operation} error:`, error, context);
    },
    [rollbackOptimisticUpdate, toast]
  );

  // Network error detection and handling
  const isNetworkError = useCallback((error: Error) => {
    return (
      error.message.includes("fetch") ||
      error.message.includes("network") ||
      error.message.includes("offline") ||
      error.name === "NetworkError"
    );
  }, []);

  // Retry with exponential backoff
  const retryWithBackoff = useCallback(
    async (
      operation: () => Promise<unknown>,
      maxRetries: number = 3,
      baseDelay: number = 1000
    ) => {
      let lastError: Error;

      for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
          return await operation();
        } catch (error) {
          lastError = error as Error;

          if (attempt === maxRetries - 1) {
            throw lastError;
          }

          // Exponential backoff with jitter
          const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      throw lastError!;
    },
    []
  );

  // Batch error recovery for multiple failed operations
  const recoverFromBatchErrors = useCallback(
    (errors: Array<{ error: Error; context: OptimisticErrorContext }>) => {
      // Group errors by operation type
      const errorsByOperation = errors.reduce(
        (acc, { error, context }) => {
          if (!acc[context.operation]) {
            acc[context.operation] = [];
          }
          acc[context.operation].push({ error, context });
          return acc;
        },
        {} as Record<
          string,
          Array<{ error: Error; context: OptimisticErrorContext }>
        >
      );

      // Handle each operation type
      Object.entries(errorsByOperation).forEach(
        ([operation, operationErrors]) => {
          const count = operationErrors.length;

          toast({
            variant: "destructive",
            title: `Multiple ${operation} operations failed`,
            description: `${count} ${operation} operations failed. Some changes may not have been saved.`,
          });

          // Rollback all failed operations
          operationErrors.forEach(({ context }) => {
            rollbackOptimisticUpdate(context);
          });
        }
      );
    },
    [rollbackOptimisticUpdate, toast]
  );

  return {
    handleOptimisticError,
    rollbackOptimisticUpdate,
    isNetworkError,
    retryWithBackoff,
    recoverFromBatchErrors,
  };
}
