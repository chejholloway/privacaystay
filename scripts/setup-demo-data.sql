-- Demo Data Setup Script
-- Creates sample properties and bookings for testing

-- First, let's create a demo host user if it doesn't exist
INSERT INTO profiles (id, email, full_name, is_host, bio)
SELECT 
  gen_random_uuid(),
  'host@privatestays.com',
  'Demo Host',
  true,
  'Demo host account with sample properties'
WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE email = 'host@privatestays.com');

-- Get the host ID for creating properties
DO $$
DECLARE
  host_uuid uuid;
  admin_uuid uuid;
  property1_uuid uuid;
  property2_uuid uuid;
  property3_uuid uuid;
BEGIN
  -- Get host ID
  SELECT id INTO host_uuid FROM profiles WHERE email = 'host@privatestays.com' OR is_host = true LIMIT 1;
  
  -- Get admin ID for creating properties if no host exists
  SELECT id INTO admin_uuid FROM profiles WHERE is_admin = true LIMIT 1;
  
  -- Use admin as host if no dedicated host exists
  IF host_uuid IS NULL THEN
    host_uuid := admin_uuid;
    UPDATE profiles SET is_host = true WHERE id = admin_uuid;
  END IF;
  
  -- Create sample properties
  INSERT INTO properties (
    id, host_id, title, description, address, city, state, country, postal_code,
    latitude, longitude, price_per_night, max_guests, bedrooms, bathrooms,
    amenities, images, property_type, base_price, cleaning_fee, minimum_stay, instant_book
  ) VALUES 
  (
    gen_random_uuid(),
    host_uuid,
    'Luxury Downtown Loft',
    'Beautiful modern loft in the heart of downtown with stunning city views. Perfect for business travelers and couples looking for a sophisticated stay.',
    '123 Main Street',
    'San Francisco',
    'California',
    'United States',
    '94102',
    37.7749,
    -122.4194,
    250.00,
    4,
    2,
    2,
    '["WiFi", "Kitchen", "Air Conditioning", "Heating", "TV", "Washer", "Dryer", "Elevator", "Gym", "Rooftop Deck"]'::jsonb,
    '["https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg", "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg", "https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg"]'::jsonb,
    'apartment',
    250.00,
    75.00,
    2,
    true
  ),
  (
    gen_random_uuid(),
    host_uuid,
    'Cozy Beach House',
    'Charming beach house just steps from the ocean. Wake up to the sound of waves and enjoy spectacular sunsets from the private deck.',
    '456 Ocean Drive',
    'Santa Monica',
    'California',
    'United States',
    '90401',
    34.0195,
    -118.4912,
    180.00,
    6,
    3,
    2,
    '["WiFi", "Kitchen", "Beach Access", "Parking", "BBQ Grill", "Outdoor Seating", "Beach Chairs", "Surfboard Storage"]'::jsonb,
    '["https://images.pexels.com/photos/1029599/pexels-photo-1029599.jpeg", "https://images.pexels.com/photos/1080696/pexels-photo-1080696.jpeg", "https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg"]'::jsonb,
    'house',
    180.00,
    100.00,
    3,
    false
  ),
  (
    gen_random_uuid(),
    host_uuid,
    'Mountain Cabin Retreat',
    'Rustic cabin nestled in the mountains with hiking trails right outside your door. Perfect for nature lovers and those seeking tranquility.',
    '789 Pine Ridge Road',
    'Lake Tahoe',
    'California',
    'United States',
    '96150',
    39.0968,
    -120.0324,
    120.00,
    8,
    4,
    3,
    '["WiFi", "Kitchen", "Fireplace", "Hot Tub", "Hiking Trails", "Mountain Views", "Parking", "Pet Friendly", "Game Room"]'::jsonb,
    '["https://images.pexels.com/photos/1029599/pexels-photo-1029599.jpeg", "https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg", "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg"]'::jsonb,
    'cabin',
    120.00,
    50.00,
    2,
    false
  ),
  (
    gen_random_uuid(),
    host_uuid,
    'Urban Studio Apartment',
    'Modern studio in trendy neighborhood with easy access to restaurants, cafes, and public transportation. Perfect for solo travelers.',
    '321 Hipster Lane',
    'Portland',
    'Oregon',
    'United States',
    '97201',
    45.5152,
    -122.6784,
    85.00,
    2,
    1,
    1,
    '["WiFi", "Kitchen", "Coffee Shop Nearby", "Public Transport", "Bike Storage", "Local Guides"]'::jsonb,
    '["https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg", "https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg"]'::jsonb,
    'studio',
    85.00,
    25.00,
    1,
    true
  ),
  (
    gen_random_uuid(),
    host_uuid,
    'Historic Brownstone',
    'Elegant historic brownstone with original architectural details and modern amenities. Located in a charming tree-lined neighborhood.',
    '567 Heritage Street',
    'Boston',
    'Massachusetts',
    'United States',
    '02101',
    42.3601,
    -71.0589,
    200.00,
    6,
    3,
    2.5,
    '["WiFi", "Kitchen", "Historic Character", "Parking", "Garden", "Original Hardwood", "Clawfoot Tub", "Library"]'::jsonb,
    '["https://images.pexels.com/photos/1080696/pexels-photo-1080696.jpeg", "https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg"]'::jsonb,
    'townhouse',
    200.00,
    60.00,
    2,
    false
  );

  RAISE NOTICE 'Sample properties created successfully!';
  
  -- Create availability for the next 90 days for all properties
  INSERT INTO property_availability (property_id, date, is_available)
  SELECT 
    p.id,
    generate_series(
      CURRENT_DATE,
      CURRENT_DATE + INTERVAL '90 days',
      INTERVAL '1 day'
    )::date as date,
    CASE 
      WHEN random() > 0.1 THEN true  -- 90% availability
      ELSE false
    END as is_available
  FROM properties p
  ON CONFLICT (property_id, date) DO NOTHING;
  
  RAISE NOTICE 'Property availability calendar created!';
  
  -- Refresh the search summary view
  PERFORM refresh_property_search_summary();
  
  RAISE NOTICE 'Search summary refreshed!';
  
END $$;

-- Display summary of created data
SELECT 
  'Demo Data Summary' as status,
  (SELECT COUNT(*) FROM properties) as total_properties,
  (SELECT COUNT(*) FROM property_availability) as availability_records,
  (SELECT COUNT(*) FROM profiles WHERE is_host = true) as host_accounts;

RAISE NOTICE '=== DEMO DATA SETUP COMPLETE ===';
RAISE NOTICE 'You now have sample properties to test with!';
RAISE NOTICE 'Visit the homepage to see the properties';
RAISE NOTICE 'Use /host/properties to manage listings as a host';
RAISE NOTICE 'Use /admin to access admin features';