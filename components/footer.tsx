"use client";

import Link from "next/link";
import { Chrome as Home } from "lucide-react";

interface FooterProps {
  variant?: "default" | "minimal";
}

export function Footer({ variant = "default" }: FooterProps) {
  if (variant === "minimal") {
    return (
      <footer className="border-t bg-slate-50">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-center space-x-2">
            <div className="bg-blue-600 p-1 rounded">
              <Home className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold">Private Stays</span>
          </div>
          <p className="text-center text-sm text-slate-500 mt-2">
            © 2025 Private Stays. All rights reserved.
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t bg-slate-50">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Home className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-xl">Private Stays</span>
            </div>
            <p className="text-slate-600 text-sm">
              Exclusive invite-only vacation rental marketplace for unique stays
              worldwide.
            </p>
            <p className="text-slate-600 text-sm">hello@privatestays.com</p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold">Quick Links</h3>
            <div className="space-y-2 text-sm">
              <Link
                href="/"
                className="block text-slate-600 hover:text-slate-900"
              >
                Browse Properties
              </Link>
              <Link
                href="/bookings"
                className="block text-slate-600 hover:text-slate-900"
              >
                My Trips
              </Link>
              <Link
                href="/favorites"
                className="block text-slate-600 hover:text-slate-900"
              >
                Wishlist
              </Link>
              <Link
                href="/messages"
                className="block text-slate-600 hover:text-slate-900"
              >
                Messages
              </Link>
            </div>
          </div>

          {/* For Hosts */}
          <div className="space-y-4">
            <h3 className="font-semibold">For Hosts</h3>
            <div className="space-y-2 text-sm">
              <Link
                href="/host/properties"
                className="block text-slate-600 hover:text-slate-900"
              >
                Manage Listings
              </Link>
              <Link
                href="/host/properties/new"
                className="block text-slate-600 hover:text-slate-900"
              >
                Add Property
              </Link>
              <Link
                href="/host/calendar"
                className="block text-slate-600 hover:text-slate-900"
              >
                Calendar
              </Link>
              <Link
                href="/host/earnings"
                className="block text-slate-600 hover:text-slate-900"
              >
                Earnings
              </Link>
              <Link
                href="/host/resources"
                className="block text-slate-600 hover:text-slate-900"
              >
                Resources
              </Link>
            </div>
          </div>

          {/* Support & Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold">Support & Legal</h3>
            <div className="space-y-2 text-sm">
              <Link
                href="/help"
                className="block text-slate-600 hover:text-slate-900"
              >
                Help Center
              </Link>
              <Link
                href="/contact"
                className="block text-slate-600 hover:text-slate-900"
              >
                Contact Us
              </Link>
              <Link
                href="/privacy"
                className="block text-slate-600 hover:text-slate-900"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="block text-slate-600 hover:text-slate-900"
              >
                Terms of Service
              </Link>
              <Link
                href="/cookies"
                className="block text-slate-600 hover:text-slate-900"
              >
                Cookie Policy
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-slate-500">
              © 2025 Private Stays. All rights reserved.
            </p>
            <div className="flex space-x-6 text-sm">
              <Link
                href="/privacy"
                className="text-slate-500 hover:text-slate-700"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="text-slate-500 hover:text-slate-700"
              >
                Terms
              </Link>
              <Link
                href="/cookies"
                className="text-slate-500 hover:text-slate-700"
              >
                Cookies
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
