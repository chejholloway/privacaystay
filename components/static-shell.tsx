import Link from "next/link";
import { Home, Heart, Calendar, MessageSquare } from "lucide-react";

interface StaticShellProps {
  children: React.ReactNode;
}

export function StaticShell({ children }: StaticShellProps) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Static Header - renders immediately */}
      <nav className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Home className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-xl">Private Stays</span>
            </Link>

            {/* Static navigation - no interactivity yet */}
            <div className="flex items-center space-x-4">
              <Link
                href="/search"
                className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Search
              </Link>
              <Link
                href="/favorites"
                className="p-2 text-gray-700 hover:text-gray-900"
                title="Wishlist"
              >
                <Heart className="h-5 w-5" />
              </Link>
              <Link
                href="/bookings"
                className="p-2 text-gray-700 hover:text-gray-900"
                title="Bookings"
              >
                <Calendar className="h-5 w-5" />
              </Link>
              <Link
                href="/messages"
                className="p-2 text-gray-700 hover:text-gray-900"
                title="Messages"
              >
                <MessageSquare className="h-5 w-5" />
              </Link>
              <div className="h-10 w-10 bg-gray-100 rounded-full animate-pulse" />
            </div>
          </div>
        </div>
      </nav>

      {/* Main content area */}
      <main className="flex-1">{children}</main>

      {/* Static Footer */}
      <footer className="border-t bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">
                Private Stays
              </h3>
              <p className="text-sm text-gray-600">
                Exclusive invite-only vacation rental marketplace
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Support</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>
                  <Link href="/help">Help Center</Link>
                </li>
                <li>
                  <Link href="/contact">Contact Us</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Legal</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>
                  <Link href="/terms">Terms of Service</Link>
                </li>
                <li>
                  <Link href="/privacy">Privacy Policy</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Company</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>
                  <Link href="/about">About</Link>
                </li>
                <li>
                  <Link href="/careers">Careers</Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
