import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/contexts/auth-context';
import { Toaster } from '@/docs/components/ui/toaster';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { LayoutErrorBoundary } from '@/docs/components/error-boundary';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Private Vacation Rentals',
  description: 'Exclusive invite-only vacation rental marketplace',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <LayoutErrorBoundary>
          <AuthProvider>
            <div className="min-h-screen flex flex-col">
              <LayoutErrorBoundary>
                <Header />
              </LayoutErrorBoundary>
              <main className="flex-1">
                <LayoutErrorBoundary>
                  {children}
                </LayoutErrorBoundary>
              </main>
              <LayoutErrorBoundary>
                <Footer />
              </LayoutErrorBoundary>
            </div>
            <Toaster />
          </AuthProvider>
        </LayoutErrorBoundary>
      </body>
    </html>
  );
}
