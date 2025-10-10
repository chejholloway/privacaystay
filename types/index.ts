export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  bio?: string | null;
  phone?: string | null;
  is_admin: boolean;
  is_host: boolean;
  created_at: string;
  updated_at: string;
}

export interface Property {
  id: string;
  host_id: string;
  title: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  latitude?: number | null;
  longitude?: number | null;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  images: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  host?: User;
  average_rating?: number;
  review_count?: number;
}

export interface Booking {
  id: string;
  property_id: string;
  guest_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  payment_status: 'unpaid' | 'paid' | 'refunded';
  payment_intent_id?: string | null;
  special_requests?: string | null;
  created_at: string;
  updated_at: string;
  property?: Property;
  guest?: User;
}

export interface Review {
  id: string;
  booking_id: string;
  property_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment?: string | null;
  review_type: 'guest_to_host' | 'host_to_guest';
  created_at: string;
  updated_at: string;
  reviewer?: User;
}

export interface Message {
  id: string;
  conversation_id: string;
  property_id?: string | null;
  sender_id: string;
  recipient_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: User;
  recipient?: User;
}

export interface InviteCode {
  id: string;
  code: string;
  created_by?: string | null;
  used_by?: string | null;
  max_uses: number;
  current_uses: number;
  expires_at?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface SearchFilters {
  city?: string;
  check_in?: string;
  check_out?: string;
  guests?: number;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
}
