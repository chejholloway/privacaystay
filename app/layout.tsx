import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import dynamic from "next/dynamic";

const ClientApp = dynamic(
  () =>
    import("@/components/client-app").then((mod) => ({
      default: mod.ClientApp,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex flex-col">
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
                <div className="h-10 w-16 bg-gray-100 rounded animate-pulse" />
                <div className="h-10 w-10 bg-gray-100 rounded-full animate-pulse" />
              </div>
            </div>
          </div>
        </nav>
        <main className="flex-1">
          <div className="container mx-auto px-4 py-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-gray-200 h-64 rounded-lg"></div>
                ))}
              </div>
            </div>
          </div>
        </main>
        <footer className="border-t bg-gray-50 py-8">
          <div className="container mx-auto px-4">
            <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          </div>
        </footer>
      </div>
    ),
  }
);

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Private Vacation Rentals",
  description: "Exclusive invite-only vacation rental marketplace",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className} suppressHydrationWarning={true}>
        <ClientApp>{children}</ClientApp>
      </body>
    </html>
  );
}
