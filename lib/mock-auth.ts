// Mock authentication for development when Supabase is having issues
export const mockUsers = {
  'admin@privatestays.com': {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'admin@privatestays.com',
    password: 'demo123',
    profile: {
      full_name: 'Admin User',
      is_admin: true,
      is_host: true,
      bio: 'System Administrator'
    }
  },
  'host@privatestays.com': {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'host@privatestays.com',
    password: 'demo123',
    profile: {
      full_name: 'Demo Host',
      is_admin: false,
      is_host: true,
      bio: 'Property Host'
    }
  },
  'guest@privatestays.com': {
    id: '550e8400-e29b-41d4-a716-446655440002',
    email: 'guest@privatestays.com',
    password: 'demo123',
    profile: {
      full_name: 'Demo Guest',
      is_admin: false,
      is_host: false,
      bio: 'Guest User'
    }
  }
};

export const mockInviteCodes = ['ADMIN2024', 'HOST2024', 'DEMO2024', 'UNLIMITED'];

export const mockProperties = [
  {
    id: '550e8400-e29b-41d4-a716-446655440100',
    host_id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Luxury Beach House',
    description: 'Beautiful oceanfront property with stunning views and modern amenities.',
    address: '123 Ocean Drive',
    city: 'Malibu',
    state: 'California',
    country: 'USA',
    postal_code: '90265',
    latitude: 34.0259,
    longitude: -118.7798,
    price_per_night: 450,
    max_guests: 8,
    bedrooms: 4,
    bathrooms: 3.5,
    amenities: ['WiFi', 'Pool', 'Hot Tub', 'Ocean View', 'Parking'],
    images: ['https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800'],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    host: {
      id: '550e8400-e29b-41d4-a716-446655440001',
      full_name: 'Demo Host',
      email: 'host@privatestays.com',
      avatar_url: null
    },
    average_rating: 4.8,
    review_count: 12
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440101',
    host_id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Mountain Cabin Retreat',
    description: 'Cozy cabin nestled in the mountains, perfect for a peaceful getaway.',
    address: '456 Pine Trail',
    city: 'Aspen',
    state: 'Colorado',
    country: 'USA',
    postal_code: '81611',
    latitude: 39.1911,
    longitude: -106.8175,
    price_per_night: 320,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    amenities: ['WiFi', 'Fireplace', 'Mountain View', 'Hiking Trails', 'Parking'],
    images: ['https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg?auto=compress&cs=tinysrgb&w=800'],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    host: {
      id: '550e8400-e29b-41d4-a716-446655440001',
      full_name: 'Demo Host',
      email: 'host@privatestays.com',
      avatar_url: null
    },
    average_rating: 4.6,
    review_count: 8
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440102',
    host_id: '550e8400-e29b-41d4-a716-446655440000',
    title: 'Downtown Penthouse',
    description: 'Modern penthouse in the heart of the city with panoramic skyline views.',
    address: '789 City Center Blvd',
    city: 'New York',
    state: 'New York',
    country: 'USA',
    postal_code: '10001',
    latitude: 40.7589,
    longitude: -73.9851,
    price_per_night: 650,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 2,
    amenities: ['WiFi', 'City View', 'Gym', 'Concierge', 'Rooftop Access'],
    images: ['https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=800'],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    host: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      full_name: 'Admin User',
      email: 'admin@privatestays.com',
      avatar_url: null
    },
    average_rating: 4.9,
    review_count: 15
  }
];