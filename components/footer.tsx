import Link from 'next/link';
import { Chrome as Home, Mail, Phone, MapPin } from 'lucide-react';

interface FooterProps {
  variant?: 'default' | 'minimal';
}

export function Footer({ variant = 'default' }: FooterProps) {
  if (variant === 'minimal') {
    return (
      <footer className="border-t bg-slate-50">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-2">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <Home className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold text-sm">Private Stays</span>
            </div>
            <p className="text-xs text-slate-500">
              © 2024 Private Stays. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t bg-slate-50">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Home className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-lg">Private Stays</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Exclusive invite-only vacation rental marketplace connecting trusted hosts with verified guests for premium travel experiences.
            </p>
            <div className="flex space-x-4">
              <div className="flex items-center space-x-2 text-sm text-slate-600">
                <Mail className="h-4 w-4" />
                <span>hello@privatestays.com</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Browse Properties
                </Link>
              </li>
              <li>
                <Link href="/bookings" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link href="/messages" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Messages
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Host Resources */}
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900">For Hosts</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/host/properties" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Manage Listings
                </Link>
              </li>
              <li>
                <Link href="/host/calendar" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Calendar
                </Link>
              </li>
              <li>
                <Link href="/host/earnings" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Earnings
                </Link>
              </li>
              <li>
                <Link href="/host/resources" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Host Resources
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Support */}
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900">Support & Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/help" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Help Center
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-200">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <p className="text-sm text-slate-500">
              © 2024 Private Stays. All rights reserved.
            </p>
            <div className="flex items-center space-x-6">
              <Link href="/privacy" className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
                Terms
              </Link>
              <Link href="/cookies" className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
                Cookies
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}