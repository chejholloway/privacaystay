/**
 * Unified Search Provider that combines legacy search context with TanStack Query integration
 * Provides backward compatibility while enabling new query-based features
 */

'use client';

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { SearchProvider } from '@/contexts/search-context';
import { EnhancedSearchProvider } from '@/contexts/enhanced-search-context';
// Note: queryClient is now created in the QueryProvider component

interface UnifiedSearchProviderProps {
  children: React.ReactNode;
  customQueryClient?: QueryClient;
  enableDevtools?: boolean;
}

/**
 * Unified provider that sets up both legacy and enhanced search contexts
 */
export function UnifiedSearchProvider({ 
  children, 
  customQueryClient,
  enableDevtools = process.env.NODE_ENV === 'development'
}: UnifiedSearchProviderProps) {
  // Create a new query client if none provided
  const client = customQueryClient || new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });

  return (
    <QueryClientProvider client={client}>
      <SearchProvider>
        <EnhancedSearchProvider>
          {children}
          {enableDevtools && <ReactQueryDevtools initialIsOpen={false} />}
        </EnhancedSearchProvider>
      </SearchProvider>
    </QueryClientProvider>
  );
}

/**
 * Legacy-compatible provider for gradual migration
 * Use this when you want to keep existing search functionality unchanged
 */
export function LegacySearchProvider({ children }: { children: React.ReactNode }) {
  return (
    <SearchProvider>
      {children}
    </SearchProvider>
  );
}

/**
 * Query-only provider for new components that only use TanStack Query
 */
export function QuerySearchProvider({ 
  children,
  customQueryClient,
  enableDevtools = process.env.NODE_ENV === 'development'
}: UnifiedSearchProviderProps) {
  // Create a new query client if none provided
  const client = customQueryClient || new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });

  return (
    <QueryClientProvider client={client}>
      {children}
      {enableDevtools && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}

/**
 * Hook to check which search providers are available in the current context
 */
export function useSearchProviderInfo() {
  const [hasLegacy, setHasLegacy] = React.useState(false);
  const [hasEnhanced, setHasEnhanced] = React.useState(false);
  const [hasQuery, setHasQuery] = React.useState(false);

  React.useEffect(() => {
    // Check for legacy search context
    try {
      const { useSearch } = require('@/contexts/search-context');
      useSearch();
      setHasLegacy(true);
    } catch {
      setHasLegacy(false);
    }

    // Check for enhanced search context
    try {
      const { useEnhancedSearch } = require('@/contexts/enhanced-search-context');
      useEnhancedSearch();
      setHasEnhanced(true);
    } catch {
      setHasEnhanced(false);
    }

    // Check for query client
    try {
      const { useQueryClient } = require('@tanstack/react-query');
      useQueryClient();
      setHasQuery(true);
    } catch {
      setHasQuery(false);
    }
  }, []);

  return {
    hasLegacy,
    hasEnhanced,
    hasQuery,
    isFullyIntegrated: hasLegacy && hasEnhanced && hasQuery,
  };
}