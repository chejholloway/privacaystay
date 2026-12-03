"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { ReducedMotion } from "@/components/reduced-motion";

// Lazy load heavy providers
const QueryProvider = dynamic(
  () =>
    import("@/components/providers/query-provider").then((mod) => ({
      default: mod.QueryProvider,
    })),
  { ssr: false }
);

const AuthProvider = dynamic(
  () =>
    import("@/contexts/auth-context").then((mod) => ({
      default: mod.AuthProvider,
    })),
  { ssr: false }
);

const InteractiveHeader = dynamic(
  () =>
    import("@/components/interactive-header").then((mod) => ({
      default: mod.InteractiveHeader,
    })),
  { ssr: false }
);

const Toaster = dynamic(
  () =>
    import("@/components/ui/toaster").then((mod) => ({ default: mod.Toaster })),
  { ssr: false }
);

interface ClientProvidersProps {
  children: React.ReactNode;
}

export function ClientProviders({ children }: ClientProvidersProps) {
  return (
    <Suspense fallback={null}>
      <QueryProvider>
        <AuthProvider>
          {/* Replace static header with interactive one after hydration */}
          <InteractiveHeader />
          {children}
          <Toaster />
          <ReducedMotion />
        </AuthProvider>
      </QueryProvider>
    </Suspense>
  );
}
