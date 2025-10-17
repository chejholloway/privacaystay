import { User, Property, Booking } from '@vacation-rental/shared-types';

// Mock Users
export const mockUsers: User[] = [
  {
    id: '1',
    email: 'guest@example.com',
    firstName: 'John',
    lastName: 'Doe',
    avatar: null,
    isHost: false,
    createdAt: '2023-01-01T00:00:00Z',
  },
  {
    id: '2',
    email: 'host@example.com',
    firstName: 'Jane',
    lastName: 'Smith',
    avatar: 'https://example.com/avatar.jpg',
    isHost: true,
    createdAt: '2023-01-01T00:00:00Z',
  },
];

// Mock Properties
export const mockProperties: Property[] = [
  {
    id: '1',
    title: 'Cozy Downtown Apartment',
    description: 'A beautiful apartment in the heart of the city',
    price: 120,
    location: 'New York, NY',
    latitude: 40.7128,
    longitude: -74.0060,
    images: [
      'https://example.com/property1-1.jpg',
      'https://example.com/property1-2.jpg',
    ],
    amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Parking'],
    hostId: '2',
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1,
    createdAt: '2023-01-01T00:00:00Z',
  },
  {
    id: '2',
    title: 'Beach House Paradise',
    description: 'Stunning beachfront property with ocean views',
    price: 250,
    location: 'Miami, FL',
    latitude: 25.7617,
    longitude: -80.1918,
    images: [
      'https://example.com/property2-1.jpg',
      'https://example.com/property2-2.jpg',
      'https://example.com/property2-3.jpg',
    ],
    amenities: ['WiFi', 'Kitchen', 'Pool', 'Beach Access', 'Parking'],
    hostId: '2',
    maxGuests: 8,
    bedrooms: 4,
    bathrooms: 3,
    createdAt: '2023-01-01T00:00:00Z',
  },
];

// Mock Bookings
export const mockBookings: Booking[] = [
  {
    id: '1',
    propertyId: '1',
    guestId: '1',
    hostId: '2',
    checkIn: '2024-01-15T15:00:00Z',
    checkOut: '2024-01-18T11:00:00Z',
    guests: 2,
    totalPrice: 360,
    status: 'confirmed',
    createdAt: '2023-12-01T00:00:00Z',
  },
  {
    id: '2',
    propertyId: '2',
    guestId: '1',
    hostId: '2',
    checkIn: '2024-02-10T15:00:00Z',
    checkOut: '2024-02-15T11:00:00Z',
    guests: 4,
    totalPrice: 1250,
    status: 'pending',
    createdAt: '2023-12-15T00:00:00Z',
  },
];

// Mock API Responses
export const mockApiResponses = {
  login: {
    user: mockUsers[0],
    token: 'mock-jwt-token',
    refreshToken: 'mock-refresh-token',
  },
  properties: {
    data: mockProperties,
    pagination: {
      page: 1,
      limit: 10,
      total: mockProperties.length,
      totalPages: 1,
    },
  },
  bookings: {
    data: mockBookings,
    pagination: {
      page: 1,
      limit: 10,
      total: mockBookings.length,
      totalPages: 1,
    },
  },
};

// Mock Search Filters
export const mockSearchFilters = {
  location: 'New York',
  checkIn: '2024-01-15',
  checkOut: '2024-01-18',
  guests: 2,
  minPrice: 50,
  maxPrice: 300,
  amenities: ['WiFi', 'Kitchen'],
};

// Mock Notification Data
export const mockNotifications = [
  {
    id: '1',
    title: 'Booking Confirmed',
    body: 'Your booking for Cozy Downtown Apartment has been confirmed',
    type: 'booking',
    data: { bookingId: '1' },
    timestamp: new Date().toISOString(),
    read: false,
  },
  {
    id: '2',
    title: 'New Message',
    body: 'You have a new message from Jane Smith',
    type: 'message',
    data: { conversationId: '1' },
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    read: true,
  },
];

// Mock Location Data
export const mockLocationData = {
  coords: {
    latitude: 40.7128,
    longitude: -74.0060,
    altitude: null,
    accuracy: 5,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: Date.now(),
};

// Mock Performance Metrics
export const mockPerformanceMetrics = {
  appStartTime: 2500,
  screenTransitionTime: 150,
  memoryUsage: 120,
  networkLatency: 200,
  imageLoadTime: 800,
};