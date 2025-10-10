/*
  # Advanced Search and Filtering Features

  ## Overview
  Enhances the existing vacation rental schema with advanced search capabilities,
  geospatial indexing, saved searches, favorites, availability calendar, and analytics.

  ## New Tables

  ### 1. `saved_searches`
  User-saved search criteria for quick access
  
  ### 2. `user_favorites`
  User favorite properties for easy access
  
  ### 3. `property_availability`
  Detailed availability calendar with dynamic pricing
  
  ### 4. `search_analytics`
  Track user search patterns for recommendations
  
  ### 5. `property_views`
  Track property view analytics for hosts and recommendations

  ## Enhanced Existing Tables
  - Add geospatial columns and indexes to properties
  - Add search optimization columns
  - Add pricing and booking rule enhancements
*/

-- Enable PostGIS extension for geospatial features
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create saved searches table
CREATE TABLE IF NOT EXISTS saved_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name varchar(255) NOT NULL,
  filters jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;

-- Create user favorites table
CREATE TABLE IF NOT EXISTS user_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, property_id)
);

ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;

-- Create property availability calendar
CREATE TABLE IF NOT EXISTS property_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  is_available boolean DEFAULT true,
  price_override decimal(10,2),
  minimum_stay integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  UNIQUE(property_id, date)
);

ALTER TABLE property_availability ENABLE ROW LEVEL SECURITY;

-- Create search analytics table
CREATE TABLE IF NOT EXISTS search_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  search_filters jsonb,
  results_count integer,
  clicked_properties uuid[],
  session_id varchar(255),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE search_analytics ENABLE ROW LEVEL SECURITY;

-- Create property views tracking table
CREATE TABLE IF NOT EXISTS property_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  session_id varchar(255),
  view_duration integer, -- in seconds
  created_at timestamptz DEFAULT now()
);

ALTER TABLE property_views ENABLE ROW LEVEL SECURITY;

-- Enhance properties table with advanced search features
ALTER TABLE properties 
ADD COLUMN IF NOT EXISTS location geography(POINT, 4326),
ADD COLUMN IF NOT EXISTS search_vector tsvector,
ADD COLUMN IF NOT EXISTS base_price decimal(10,2),
ADD COLUMN IF NOT EXISTS cleaning_fee decimal(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS service_fee_percentage decimal(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS minimum_stay integer DEFAULT 1,
ADD COLUMN IF NOT EXISTS maximum_stay integer,
ADD COLUMN IF NOT EXISTS instant_book boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS property_type varchar(50),
ADD COLUMN IF NOT EXISTS accessibility_features text[];

-- Update base_price from existing price_per_night for existing records
UPDATE properties 
SET base_price = price_per_night 
WHERE base_price IS NULL;

-- Create geospatial point from latitude/longitude for existing records
UPDATE properties 
SET location = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND location IS NULL;

-- Create search vector from title and description for existing records
UPDATE properties 
SET search_vector = to_tsvector('english', title || ' ' || description || ' ' || city || ' ' || state)
WHERE search_vector IS NULL;

-- Create indexes for performance optimization

-- Geospatial indexes
CREATE INDEX IF NOT EXISTS idx_properties_location ON properties USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_properties_location_city ON properties(city, location) WHERE location IS NOT NULL;

-- Search indexes
CREATE INDEX IF NOT EXISTS idx_properties_search_vector ON properties USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_properties_title_gin ON properties USING GIN(to_tsvector('english', title));
CREATE INDEX IF NOT EXISTS idx_properties_description_gin ON properties USING GIN(to_tsvector('english', description));

-- Price and filtering indexes
CREATE INDEX IF NOT EXISTS idx_properties_price_range ON properties(price_per_night) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_base_price ON properties(base_price) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_guests ON properties(max_guests) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_bedrooms ON properties(bedrooms) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_bathrooms ON properties(bathrooms) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_property_type ON properties(property_type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_instant_book ON properties(instant_book) WHERE is_active = true;

-- Amenities search index (GIN for JSONB)
CREATE INDEX IF NOT EXISTS idx_properties_amenities_gin ON properties USING GIN(amenities);

-- Availability calendar indexes
CREATE INDEX IF NOT EXISTS idx_property_availability_date ON property_availability(property_id, date);
CREATE INDEX IF NOT EXISTS idx_property_availability_range ON property_availability(property_id, date, is_available);

-- Analytics indexes
CREATE INDEX IF NOT EXISTS idx_search_analytics_user_id ON search_analytics(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_search_analytics_session ON search_analytics(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_property_views_property_id ON property_views(property_id, created_at);
CREATE INDEX IF NOT EXISTS idx_property_views_user_id ON property_views(user_id, created_at);

-- Saved searches and favorites indexes
CREATE INDEX IF NOT EXISTS idx_saved_searches_user_id ON saved_searches(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_user_favorites_user_id ON user_favorites(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_user_favorites_property_id ON user_favorites(property_id, created_at);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_properties_active_location ON properties(is_active, location) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_properties_active_price_guests ON properties(is_active, price_per_night, max_guests) WHERE is_active = true;

-- RLS Policies for new tables

-- Saved searches policies
CREATE POLICY "Users can view own saved searches"
  ON saved_searches FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own saved searches"
  ON saved_searches FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own saved searches"
  ON saved_searches FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own saved searches"
  ON saved_searches FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- User favorites policies
CREATE POLICY "Users can view own favorites"
  ON user_favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own favorites"
  ON user_favorites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own favorites"
  ON user_favorites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Property availability policies
CREATE POLICY "Anyone can view property availability"
  ON property_availability FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Hosts can manage their property availability"
  ON property_availability FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM properties
      WHERE properties.id = property_availability.property_id
      AND properties.host_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM properties
      WHERE properties.id = property_availability.property_id
      AND properties.host_id = auth.uid()
    )
  );

-- Search analytics policies (privacy-focused)
CREATE POLICY "Users can view own search analytics"
  ON search_analytics FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert search analytics"
  ON search_analytics FOR INSERT
  TO authenticated
  WITH CHECK (true); -- Allow system to track searches

-- Property views policies
CREATE POLICY "Hosts can view their property analytics"
  ON property_views FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM properties
      WHERE properties.id = property_views.property_id
      AND properties.host_id = auth.uid()
    )
  );

CREATE POLICY "System can track property views"
  ON property_views FOR INSERT
  TO authenticated
  WITH CHECK (true); -- Allow system to track views

-- Functions for search and recommendations

-- Function to update search vector when properties are modified
CREATE OR REPLACE FUNCTION update_property_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector = to_tsvector('english', 
    COALESCE(NEW.title, '') || ' ' || 
    COALESCE(NEW.description, '') || ' ' || 
    COALESCE(NEW.city, '') || ' ' || 
    COALESCE(NEW.state, '') || ' ' ||
    COALESCE(NEW.country, '')
  );
  
  -- Update geospatial location if coordinates changed
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.location = ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for search vector updates
DROP TRIGGER IF EXISTS update_property_search_vector_trigger ON properties;
CREATE TRIGGER update_property_search_vector_trigger
  BEFORE INSERT OR UPDATE ON properties
  FOR EACH ROW
  EXECUTE FUNCTION update_property_search_vector();

-- Function to check property availability for date range
CREATE OR REPLACE FUNCTION check_property_availability(
  property_uuid uuid,
  check_in_date date,
  check_out_date date
)
RETURNS boolean AS $$
DECLARE
  unavailable_count integer;
  booking_conflict_count integer;
BEGIN
  -- Check availability calendar
  SELECT COUNT(*)
  INTO unavailable_count
  FROM property_availability
  WHERE property_id = property_uuid
    AND date >= check_in_date
    AND date < check_out_date
    AND is_available = false;
  
  -- Check for booking conflicts
  SELECT COUNT(*)
  INTO booking_conflict_count
  FROM bookings
  WHERE property_id = property_uuid
    AND status IN ('confirmed', 'pending')
    AND NOT (check_out <= check_in_date OR check_in >= check_out_date);
  
  RETURN unavailable_count = 0 AND booking_conflict_count = 0;
END;
$$ LANGUAGE plpgsql;

-- Function to get property price for specific dates
CREATE OR REPLACE FUNCTION get_property_price_for_dates(
  property_uuid uuid,
  check_in_date date,
  check_out_date date
)
RETURNS TABLE(
  total_nights integer,
  base_total decimal,
  cleaning_fee decimal,
  service_fee decimal,
  total_price decimal
) AS $$
DECLARE
  property_record properties%ROWTYPE;
  nights integer;
  base_price_total decimal;
  override_total decimal;
  cleaning_fee_amount decimal;
  service_fee_amount decimal;
BEGIN
  -- Get property details
  SELECT * INTO property_record
  FROM properties
  WHERE id = property_uuid;
  
  IF NOT FOUND THEN
    RETURN;
  END IF;
  
  -- Calculate nights
  nights := check_out_date - check_in_date;
  
  -- Calculate base price total
  base_price_total := COALESCE(property_record.base_price, property_record.price_per_night) * nights;
  
  -- Check for price overrides in availability calendar
  SELECT COALESCE(SUM(COALESCE(price_override, property_record.base_price, property_record.price_per_night)), base_price_total)
  INTO override_total
  FROM property_availability
  WHERE property_id = property_uuid
    AND date >= check_in_date
    AND date < check_out_date;
  
  -- Use override total if available, otherwise base total
  base_price_total := COALESCE(override_total, base_price_total);
  
  -- Calculate fees
  cleaning_fee_amount := COALESCE(property_record.cleaning_fee, 0);
  service_fee_amount := base_price_total * COALESCE(property_record.service_fee_percentage, 0) / 100;
  
  RETURN QUERY SELECT 
    nights,
    base_price_total,
    cleaning_fee_amount,
    service_fee_amount,
    base_price_total + cleaning_fee_amount + service_fee_amount;
END;
$$ LANGUAGE plpgsql;

-- Function for geospatial search within radius
CREATE OR REPLACE FUNCTION search_properties_within_radius(
  center_lat double precision,
  center_lng double precision,
  radius_km double precision DEFAULT 50
)
RETURNS TABLE(
  property_id uuid,
  distance_km double precision
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    ST_Distance(
      p.location,
      ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)
    ) / 1000 as distance_km
  FROM properties p
  WHERE p.location IS NOT NULL
    AND p.is_active = true
    AND ST_DWithin(
      p.location,
      ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326),
      radius_km * 1000
    )
  ORDER BY distance_km;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at on new tables
CREATE TRIGGER update_saved_searches_updated_at
  BEFORE UPDATE ON saved_searches
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create materialized view for property search optimization
CREATE MATERIALIZED VIEW IF NOT EXISTS property_search_summary AS
SELECT 
  p.id,
  p.title,
  p.city,
  p.state,
  p.country,
  p.price_per_night,
  p.base_price,
  p.max_guests,
  p.bedrooms,
  p.bathrooms,
  p.property_type,
  p.instant_book,
  p.location,
  p.search_vector,
  p.amenities,
  p.images,
  p.is_active,
  p.host_id,
  COALESCE(AVG(r.rating), 0) as average_rating,
  COUNT(r.id) as review_count,
  COUNT(pv.id) as view_count
FROM properties p
LEFT JOIN reviews r ON p.id = r.property_id AND r.review_type = 'guest_to_host'
LEFT JOIN property_views pv ON p.id = pv.property_id
WHERE p.is_active = true
GROUP BY p.id, p.title, p.city, p.state, p.country, p.price_per_night, p.base_price,
         p.max_guests, p.bedrooms, p.bathrooms, p.property_type, p.instant_book,
         p.location, p.search_vector, p.amenities, p.images, p.is_active, p.host_id;

-- Create index on materialized view
CREATE INDEX IF NOT EXISTS idx_property_search_summary_location ON property_search_summary USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_property_search_summary_price ON property_search_summary(base_price);
CREATE INDEX IF NOT EXISTS idx_property_search_summary_rating ON property_search_summary(average_rating DESC);

-- Function to refresh the materialized view
CREATE OR REPLACE FUNCTION refresh_property_search_summary()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY property_search_summary;
END;
$$ LANGUAGE plpgsql;

-- Create a function to be called periodically to refresh the view
-- This should be called by a cron job or scheduled task
COMMENT ON FUNCTION refresh_property_search_summary() IS 'Refresh the property search summary materialized view. Should be called periodically.';