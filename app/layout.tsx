import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { LazyClientApp } from "@/components/lazy-client-app";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  variable: "--font-inter",
});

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
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://images.pexels.com" />
        <link rel="dns-prefetch" href="https://images.pexels.com" />
      </head>
      <body className="font-sans antialiased">
        <LazyClientApp>{children}</LazyClientApp>
      </body>
    </html>
  );
}
