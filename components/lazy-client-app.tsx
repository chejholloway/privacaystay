"use client";

import dynamic from "next/dynamic";

// dynamic(..., { ssr: false }) is only allowed inside Client Components
// (Next.js 15+), so the dynamic import lives here rather than in app/layout.tsx.
const ClientApp = dynamic(
  () =>
    import("@/components/client-app").then((mod) => ({
      default: mod.ClientApp,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex flex-col bg-white">
        {/* Optimized loading skeleton */}
        <nav className="border-b bg-white">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="bg-blue-600 p-2 rounded-lg">
                  <div className="h-6 w-6" />
                </div>
                <span className="font-bold text-xl">Private Stays</span>
              </div>
              <div className="flex items-center space-x-4">
                <div className="h-8 w-16 bg-gray-100 rounded animate-pulse" />
                <div className="h-8 w-8 bg-gray-100 rounded-full animate-pulse" />
              </div>
            </div>
          </div>
        </nav>
        <main className="flex-1 bg-gray-50">
          <div className="container mx-auto px-4 py-8">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-gray-200 rounded w-1/4" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-lg shadow-sm">
                    <div className="h-48 bg-gray-200 rounded-t-lg" />
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-gray-200 rounded w-3/4" />
                      <div className="h-4 bg-gray-200 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    ),
  }
);

export function LazyClientApp({ children }: { children: React.ReactNode }) {
  return <ClientApp>{children}</ClientApp>;
}
