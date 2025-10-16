"use client";

import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import dynamic from "next/dynamic";

// Lazy load DevTools only in development
const ReactQueryDevtools = dynamic(
  () =>
    import("@tanstack/react-query-devtools").then((mod) => ({
      default: mod.ReactQueryDevtools,
    })),
  { ssr: false }
);

// Lazy load error boundary
const QueryErrorBoundaryWithNetwork = dynamic(
  () =>
    import("@/components/query-error-boundary").then((mod) => ({
      default: mod.QueryErrorBoundaryWithNetwork,
    })),
  { ssr: false }
);

interface QueryProviderProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = React.useState(() => getQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <QueryErrorBoundaryWithNetwork>{children}</QueryErrorBoundaryWithNetwork>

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

export { useQueryClient } from "@tanstack/react-query";
