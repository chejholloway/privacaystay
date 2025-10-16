"use client";

import { AuthProvider } from "@/contexts/auth-context";
import { QueryProvider } from "@/components/providers/query-provider";
import { Toaster } from "@/components/ui/toaster";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { LayoutErrorBoundary } from "@/components/error-boundary";
import { QueryErrorBoundary } from "@/components/query-error-boundary";

interface ClientAppProps {
  children: React.ReactNode;
}

export function ClientApp({ children }: ClientAppProps) {
  return (
    <LayoutErrorBoundary>
      <QueryProvider>
        <QueryErrorBoundary>
          <AuthProvider>
            <div className="min-h-screen flex flex-col">
              <LayoutErrorBoundary>
                <Header />
              </LayoutErrorBoundary>
              <main className="flex-1">
                <LayoutErrorBoundary>{children}</LayoutErrorBoundary>
              </main>
              <LayoutErrorBoundary>
                <Footer />
              </LayoutErrorBoundary>
            </div>
            <Toaster />
          </AuthProvider>
        </QueryErrorBoundary>
      </QueryProvider>
    </LayoutErrorBoundary>
  );
}
