import React from "react";
import { render, RenderOptions } from "@testing-library/react";
import { vi } from "vitest";
import { Property } from "@/types";

// Mock property data for testing
export const mockProperty: Property = {
  id: "1",
  title: "Beautiful Beach House",
  description: "A stunning beachfront property with amazing ocean views",
  price_per_night: 250,
  location: "Malibu, CA",
  bedrooms: 3,
  bathrooms: 2,
  max_guests: 6,
  amenities: ["WiFi", "Pool", "Beach Access", "Parking"],
  images: ["https://example.com/image1.jpg", "https://example.com/image2.jpg"],
  host_id: "host-1",
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
  is_active: true,
  address: "123 Beach Road",
  city: "Malibu",
  state: "CA",
  country: "USA",
  postal_code: "90265",
};

export const mockProperties: Property[] = [
  mockProperty,
  {
    ...mockProperty,
    id: "2",
    title: "Mountain Cabin Retreat",
    location: "Aspen, CO",
    price_per_night: 180,
    bedrooms: 2,
    bathrooms: 1,
    max_guests: 4,
    amenities: ["WiFi", "Fireplace", "Hot Tub", "Ski Access"],
  },
  {
    ...mockProperty,
    id: "3",
    title: "Urban Loft Downtown",
    location: "New York, NY",
    price_per_night: 320,
    bedrooms: 1,
    bathrooms: 1,
    max_guests: 2,
    amenities: ["WiFi", "Gym", "Rooftop Access", "Concierge"],
  },
];

// Mock user data
export const mockUser = {
  id: "user-1",
  email: "test@example.com",
  full_name: "Test User",
  avatar_url: "https://example.com/avatar.jpg",
  is_host: false,
  is_admin: false,
};

export const mockHostUser = {
  ...mockUser,
  id: "host-1",
  email: "host@example.com",
  full_name: "Host User",
  is_host: true,
};

export const mockAdminUser = {
  ...mockUser,
  id: "admin-1",
  email: "admin@example.com",
  full_name: "Admin User",
  is_admin: true,
};

// Custom render function with providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>;
};

const customRender = (
  ui: React.ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from "@testing-library/react";
export { customRender as render };

// Utility functions for testing
export const createMockViewPreference = (view: "grid" | "list" = "grid") => ({
  userId: "user-1",
  sessionId: "session-1",
  viewType: view,
  timestamp: new Date().toISOString(),
});

// Mock window.matchMedia for responsive tests
export const mockMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(), // deprecated
      removeListener: vi.fn(), // deprecated
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

// Mock sessionStorage
export const mockSessionStorage = () => {
  const storage: { [key: string]: string } = {};

  Object.defineProperty(window, "sessionStorage", {
    value: {
      getItem: vi.fn((key: string) => storage[key] || null),
      setItem: vi.fn((key: string, value: string) => {
        storage[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        delete storage[key];
      }),
      clear: vi.fn(() => {
        Object.keys(storage).forEach((key) => delete storage[key]);
      }),
    },
    writable: true,
  });

  return storage;
};
