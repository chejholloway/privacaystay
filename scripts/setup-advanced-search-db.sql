-- Setup script for Advanced Search Database Features
-- Run this after applying the migration to verify and populate initial data

-- Verify all new tables exist
DO $$
BEGIN
    -- Check if all new tables were created
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'saved_searches') THEN
        RAISE EXCEPTION 'Table saved_searches was not created';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user_favorites') THEN
        RAISE EXCEPTION 'Table user_favorites was not created';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'property_availability') THEN
        RAISE EXCEPTION 'Table property_availability was not created';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'search_analytics') THEN
        RAISE EXCEPTION 'Table search_analytics was not created';
    END IF;
    
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'property_views') THEN
        RAISE EXCEPTION 'Table property_views was not created';
    END IF;
    
    RAISE NOTICE 'All new tables created successfully';
END $$;

-- Verify new columns were added to properties table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'properties' AND column_name = 'location'
    ) THEN
        RAISE EXCEPTION 'Column location was not added to properties table';
    END IF;
    
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'properties' AND column_name = 'search_vector'
    ) THEN
        RAISE EXCEPTION 'Column search_vector was not added to properties table';
    END IF;
    
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'properties' AND column_name = 'property_type'
    ) THEN
        RAISE EXCEPTION 'Column property_type was not added to properties table';
    END IF;
    
    RAISE NOTICE 'All new columns added successfully to properties table';
END $$;

-- Verify indexes were created
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_indexes 
        WHERE tablename = 'properties' AND indexname = 'idx_properties_location'
    ) THEN
        RAISE EXCEPTION 'Geospatial index idx_properties_location was not created';
    END IF;
    
    IF NOT EXISTS (
        SELECT FROM pg_indexes 
        WHERE tablename = 'properties' AND indexname = 'idx_properties_search_vector'
    ) THEN
        RAISE EXCEPTION 'Search vector index idx_properties_search_vector was not created';
    END IF;
    
    RAISE NOTICE 'All indexes created successfully';
END $$;

-- Verify functions were created
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_name = 'check_property_availability'
    ) THEN
        RAISE EXCEPTION 'Function check_property_availability was not created';
    END IF;
    
    IF NOT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_name = 'get_property_price_for_dates'
    ) THEN
        RAISE EXCEPTION 'Function get_property_price_for_dates was not created';
    END IF;
    
    IF NOT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_name = 'search_properties_within_radius'
    ) THEN
        RAISE EXCEPTION 'Function search_properties_within_radius was not created';
    END IF;
    
    RAISE NOTICE 'All functions created successfully';
END $$;

-- Update existing properties with sample property types if not set
UPDATE properties 
SET property_type = CASE 
    WHEN bedrooms >= 4 THEN 'house'
    WHEN bedrooms >= 2 THEN 'apartment'
    WHEN bedrooms = 1 THEN 'studio'
    ELSE 'room'
END
WHERE property_type IS NULL;

-- Create sample availability data for next 365 days for existing properties
-- This ensures properties show as available by default
INSERT INTO property_availability (property_id, date, is_available)
SELECT 
    p.id,
    generate_series(
        CURRENT_DATE,
        CURRENT_DATE + INTERVAL '365 days',
        INTERVAL '1 day'
    )::date as date,
    true as is_available
FROM properties p
WHERE p.is_active = true
ON CONFLICT (property_id, date) DO NOTHING;

-- Refresh the materialized view
SELECT refresh_property_search_summary();

-- Display summary of database setup
SELECT 
    'Database Setup Complete' as status,
    (SELECT COUNT(*) FROM properties WHERE location IS NOT NULL) as properties_with_location,
    (SELECT COUNT(*) FROM properties WHERE search_vector IS NOT NULL) as properties_with_search_vector,
    (SELECT COUNT(*) FROM property_availability) as availability_records,
    (SELECT COUNT(*) FROM property_search_summary) as search_summary_records;

RAISE NOTICE 'Advanced Search Database Setup Complete!';
RAISE NOTICE 'Next steps:';
RAISE NOTICE '1. Update your application types to include new interfaces';
RAISE NOTICE '2. Implement the SearchProvider context';
RAISE NOTICE '3. Create the enhanced search API endpoints';
RAISE NOTICE '4. Build the new search components';