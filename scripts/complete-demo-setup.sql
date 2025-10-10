-- Complete Demo Setup Script
-- Run this to set up everything needed for testing

\echo '=== STARTING COMPLETE DEMO SETUP ==='
\echo ''

-- Step 1: Create invite codes
\echo '1. Creating invite codes...'
\i scripts/create-demo-accounts.sql

\echo ''
\echo '2. Setting up admin user...'
\i scripts/setup-admin-user.sql

\echo ''
\echo '3. Creating demo data...'
\i scripts/setup-demo-data.sql

\echo ''
\echo '4. Setting up advanced search database...'
\i scripts/setup-advanced-search-db.sql

\echo ''
\echo '=== DEMO SETUP COMPLETE ==='
\echo ''
\echo 'NEXT STEPS:'
\echo '1. Go to /signup and create an account with invite code: ADMIN2024'
\echo '2. Use email: admin@privatestays.com (or any email you prefer)'
\echo '3. After signup, you will have admin and host privileges'
\echo '4. Visit /admin for admin dashboard'
\echo '5. Visit /host/properties to see sample properties'
\echo '6. Visit / to see the main property listings'
\echo ''
\echo 'Available invite codes:'
\echo '- ADMIN2024 (10 uses, admin privileges)'
\echo '- HOST2024 (20 uses, host privileges)'  
\echo '- DEMO2024 (50 uses, guest accounts)'
\echo '- UNLIMITED (999 uses, never expires)'