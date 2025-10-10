-- Direct PostgreSQL Setup Script
-- Run this against your Docker PostgreSQL database

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Create auth schema (simplified version of Supabase auth)
CREATE SCHEMA IF NOT EXISTS auth;

-- Create users table (simplified auth.users equivalent)
CREATE TABLE IF NOT EXISTS auth.users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text UNIQUE NOT NULL,
    encrypted_password text,
    email_confirmed_at timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Now run the original vacation rental schema
\i supabase/migrations/20251006235815_create_vacation_rental_schema.sql

-- Run the advanced search features
\i supabase/migrations/20251009000000_add_advanced_search_features.sql

-- Create demo data
\i scripts/create-demo-accounts.sql
\i scripts/setup-demo-data.sql

RAISE NOTICE 'Direct PostgreSQL setup complete!';
RAISE NOTICE 'Note: You will need to implement authentication manually';
RAISE NOTICE 'Consider using Supabase CLI for full feature compatibility';