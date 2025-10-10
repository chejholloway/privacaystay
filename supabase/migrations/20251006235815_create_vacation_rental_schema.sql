/*
  # Vacation Rental Marketplace Schema

  ## Overview
  Private, invite-only vacation rental marketplace with complete booking and messaging system.

  ## New Tables

  ### 1. `profiles`
  Extends auth.users with additional user information
  - `id` (uuid, FK to auth.users)
  - `email` (text)
  - `full_name` (text)
  - `avatar_url` (text, optional)
  - `bio` (text, optional)
  - `phone` (text, optional)
  - `is_admin` (boolean, default false)
  - `is_host` (boolean, default false)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `invite_codes`
  Manages invite-only access system
  - `id` (uuid, primary key)
  - `code` (text, unique)
  - `created_by` (uuid, FK to profiles)
  - `used_by` (uuid, FK to profiles, nullable)
  - `max_uses` (integer, default 1)
  - `current_uses` (integer, default 0)
  - `expires_at` (timestamptz, nullable)
  - `is_active` (boolean, default true)
  - `created_at` (timestamptz)

  ### 3. `properties`
  Vacation rental listings
  - `id` (uuid, primary key)
  - `host_id` (uuid, FK to profiles)
  - `title` (text)
  - `description` (text)
  - `address` (text)
  - `city` (text)
  - `state` (text)
  - `country` (text)
  - `postal_code` (text)
  - `latitude` (numeric, optional)
  - `longitude` (numeric, optional)
  - `price_per_night` (numeric)
  - `max_guests` (integer)
  - `bedrooms` (integer)
  - `bathrooms` (numeric)
  - `amenities` (jsonb, array of amenity objects)
  - `images` (jsonb, array of image URLs)
  - `is_active` (boolean, default true)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. `bookings`
  Reservation system
  - `id` (uuid, primary key)
  - `property_id` (uuid, FK to properties)
  - `guest_id` (uuid, FK to profiles)
  - `check_in` (date)
  - `check_out` (date)
  - `guests` (integer)
  - `total_price` (numeric)
  - `status` (text: pending, confirmed, cancelled, completed)
  - `payment_status` (text: unpaid, paid, refunded)
  - `payment_intent_id` (text, nullable)
  - `special_requests` (text, optional)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 5. `reviews`
  Rating and review system
  - `id` (uuid, primary key)
  - `booking_id` (uuid, FK to bookings, unique)
  - `property_id` (uuid, FK to properties)
  - `reviewer_id` (uuid, FK to profiles)
  - `reviewee_id` (uuid, FK to profiles)
  - `rating` (integer, 1-5)
  - `comment` (text, optional)
  - `review_type` (text: guest_to_host, host_to_guest)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 6. `messages`
  Messaging system between hosts and guests
  - `id` (uuid, primary key)
  - `conversation_id` (uuid)
  - `property_id` (uuid, FK to properties, nullable)
  - `sender_id` (uuid, FK to profiles)
  - `recipient_id` (uuid, FK to profiles)
  - `content` (text)
  - `is_read` (boolean, default false)
  - `created_at` (timestamptz)

  ## Security
  - RLS enabled on all tables
  - Authenticated users can read their own data
  - Users can update their own profiles
  - Hosts can manage their properties
  - Booking and review policies enforce business rules
  - Admin users have elevated permissions
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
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

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE invite_codes ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE properties ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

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

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_properties_host_id ON properties(host_id);
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_is_active ON properties(is_active);
CREATE INDEX IF NOT EXISTS idx_bookings_property_id ON bookings(property_id);
CREATE INDEX IF NOT EXISTS idx_bookings_guest_id ON bookings(guest_id);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_reviews_property_id ON reviews(property_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_recipient ON messages(sender_id, recipient_id);

-- RLS Policies

-- Profiles policies
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Invite codes policies
CREATE POLICY "Anyone can read active unexpired codes"
  ON invite_codes FOR SELECT
  TO authenticated
  USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY "Admins can manage invite codes"
  ON invite_codes FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Properties policies
CREATE POLICY "Anyone can view active properties"
  ON properties FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Hosts can create properties"
  ON properties FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = host_id AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_host = true
    )
  );

CREATE POLICY "Hosts can update own properties"
  ON properties FOR UPDATE
  TO authenticated
  USING (auth.uid() = host_id)
  WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts can delete own properties"
  ON properties FOR DELETE
  TO authenticated
  USING (auth.uid() = host_id);

-- Bookings policies
CREATE POLICY "Users can view their own bookings"
  ON bookings FOR SELECT
  TO authenticated
  USING (
    auth.uid() = guest_id OR
    auth.uid() IN (SELECT host_id FROM properties WHERE properties.id = bookings.property_id)
  );

CREATE POLICY "Guests can create bookings"
  ON bookings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = guest_id);

CREATE POLICY "Guests and hosts can update relevant bookings"
  ON bookings FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = guest_id OR
    auth.uid() IN (SELECT host_id FROM properties WHERE properties.id = bookings.property_id)
  )
  WITH CHECK (
    auth.uid() = guest_id OR
    auth.uid() IN (SELECT host_id FROM properties WHERE properties.id = bookings.property_id)
  );

-- Reviews policies
CREATE POLICY "Anyone can view reviews"
  ON reviews FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Reviewers can create reviews"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reviewer_id);

CREATE POLICY "Reviewers can update own reviews"
  ON reviews FOR UPDATE
  TO authenticated
  USING (auth.uid() = reviewer_id)
  WITH CHECK (auth.uid() = reviewer_id);

-- Messages policies
CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Recipients can mark messages as read"
  ON messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = recipient_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_properties_updated_at
  BEFORE UPDATE ON properties
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();