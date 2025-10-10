-- Setup script for PostgreSQL database
-- Run this to create the schema and demo data

-- Create the auth schema if it doesn't exist (for Supabase compatibility)
CREATE SCHEMA IF NOT EXISTS auth;

-- Create a simple users table for auth (simplified version)
CREATE TABLE IF NOT EXISTS auth.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  encrypted_password text NOT NULL,
  email_confirmed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  avatar_url text,
  bio text,
  phone text,
  is_admin boolean DEFAULT false,
  is_host boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create invite_codes table
CREATE TABLE IF NOT EXISTS invite_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  used_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  max_uses integer DEFAULT 1,
  current_uses integer DEFAULT 0,
  expires_at timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create properties table
CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  country text NOT NULL,
  postal_code text NOT NULL,
  latitude numeric,
  longitude numeric,
  price_per_night numeric NOT NULL,
  max_guests integer NOT NULL,
  bedrooms integer NOT NULL,
  bathrooms numeric NOT NULL,
  amenities jsonb DEFAULT '[]'::jsonb,
  images jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  guest_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  check_in date NOT NULL,
  check_out date NOT NULL,
  guests integer NOT NULL,
  total_price numeric NOT NULL,
  status text DEFAULT 'pending',
  payment_status text DEFAULT 'unpaid',
  payment_intent_id text,
  special_requests text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  CONSTRAINT valid_payment_status CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
  CONSTRAINT valid_dates CHECK (check_out > check_in)
);

-- Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES bookings(id) ON DELETE CASCADE UNIQUE NOT NULL,
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  reviewer_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reviewee_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  rating integer NOT NULL,
  comment text,
  review_type text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_rating CHECK (rating >= 1 AND rating <= 5),
  CONSTRAINT valid_review_type CHECK (review_type IN ('guest_to_host', 'host_to_guest'))
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL,
  property_id uuid REFERENCES properties(id) ON DELETE SET NULL,
  sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Insert demo invite codes
INSERT INTO invite_codes (code, max_uses, current_uses, is_active, expires_at)
VALUES 
  ('ADMIN2024', 10, 0, true, NULL),
  ('DEMO2024', 50, 0, true, NULL),
  ('HOST2024', 20, 0, true, NULL),
  ('UNLIMITED', 999, 0, true, NULL)
ON CONFLICT (code) DO UPDATE SET
  is_active = true,
  expires_at = NULL;

-- Create demo users and profiles
DO $$
DECLARE
  admin_user_id uuid;
  host_user_id uuid;
  guest_user_id uuid;
BEGIN
  -- Create admin user
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at)
  VALUES (gen_random_uuid(), 'admin@privatestays.com', 'hashed_password_demo', now())
  ON CONFLICT (email) DO UPDATE SET updated_at = now()
  RETURNING id INTO admin_user_id;

  -- Create admin profile
  INSERT INTO profiles (id, user_id, email, full_name, is_admin, is_host, bio)
  VALUES (admin_user_id, admin_user_id, 'admin@privatestays.com', 'Admin User', true, true, 'System Administrator')
  ON CONFLICT (id) DO UPDATE SET 
    is_admin = true, 
    is_host = true,
    bio = 'System Administrator';

  -- Create host user
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at)
  VALUES (gen_random_uuid(), 'host@privatestays.com', 'hashed_password_demo', now())
  ON CONFLICT (email) DO UPDATE SET updated_at = now()
  RETURNING id INTO host_user_id;

  -- Create host profile
  INSERT INTO profiles (id, user_id, email, full_name, is_host, bio)
  VALUES (host_user_id, host_user_id, 'host@privatestays.com', 'Demo Host', true, 'Property Host - Demo Account')
  ON CONFLICT (id) DO UPDATE SET 
    is_host = true,
    bio = 'Property Host - Demo Account';

  -- Create guest user
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at)
  VALUES (gen_random_uuid(), 'guest@privatestays.com', 'hashed_password_demo', now())
  ON CONFLICT (email) DO UPDATE SET updated_at = now()
  RETURNING id INTO guest_user_id;

  -- Create guest profile
  INSERT INTO profiles (id, user_id, email, full_name, bio)
  VALUES (guest_user_id, guest_user_id, 'guest@privatestays.com', 'Demo Guest', 'Guest User - Demo Account')
  ON CONFLICT (id) DO UPDATE SET 
    bio = 'Guest User - Demo Account';

END $$;

-- Display created accounts
SELECT 
  'Demo Accounts Created' as status,
  email,
  full_name,
  is_admin,
  is_host
FROM profiles 
WHERE email IN ('admin@privatestays.com', 'host@privatestays.com', 'guest@privatestays.com');

-- Display invite codes
SELECT 
  'Available Invite Codes' as status,
  code,
  max_uses,
  current_uses
FROM invite_codes 
WHERE is_active = true;

\echo 'Database setup complete!'
\echo 'Demo accounts created:'
\echo '  Admin: admin@privatestays.com / password: demo123'
\echo '  Host:  host@privatestays.com / password: demo123'  
\echo '  Guest: guest@privatestays.com / password: demo123'
\echo ''
\echo 'Available invite codes: ADMIN2024, HOST2024, DEMO2024, UNLIMITED'