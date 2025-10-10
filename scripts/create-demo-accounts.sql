-- Demo Account Setup Script
-- This script creates invite codes and demo accounts for testing

-- Create admin invite codes that don't expire
INSERT INTO invite_codes (code, max_uses, current_uses, is_active, expires_at)
VALUES 
  ('ADMIN2024', 10, 0, true, NULL),
  ('DEMO2024', 50, 0, true, NULL),
  ('HOST2024', 20, 0, true, NULL)
ON CONFLICT (code) DO UPDATE SET
  is_active = true,
  expires_at = NULL;

-- Display the created invite codes
SELECT 
  'Invite Codes Created' as status,
  code,
  max_uses,
  current_uses,
  'Use these codes to register new accounts' as instructions
FROM invite_codes 
WHERE code IN ('ADMIN2024', 'DEMO2024', 'HOST2024');

-- Instructions for manual account creation
DO $$
BEGIN
  RAISE NOTICE '=== DEMO ACCOUNT SETUP INSTRUCTIONS ===';
  RAISE NOTICE '';
  RAISE NOTICE '1. ADMIN ACCOUNT:';
  RAISE NOTICE '   - Go to /signup';
  RAISE NOTICE '   - Use invite code: ADMIN2024';
  RAISE NOTICE '   - Email: admin@privatestays.com';
  RAISE NOTICE '   - After signup, run the admin-setup script';
  RAISE NOTICE '';
  RAISE NOTICE '2. HOST DEMO ACCOUNT:';
  RAISE NOTICE '   - Go to /signup';
  RAISE NOTICE '   - Use invite code: HOST2024';
  RAISE NOTICE '   - Email: host@privatestays.com';
  RAISE NOTICE '   - After signup, run the host-setup script';
  RAISE NOTICE '';
  RAISE NOTICE '3. GUEST DEMO ACCOUNT:';
  RAISE NOTICE '   - Go to /signup';
  RAISE NOTICE '   - Use invite code: DEMO2024';
  RAISE NOTICE '   - Email: guest@privatestays.com';
  RAISE NOTICE '';
  RAISE NOTICE '4. After creating accounts, run:';
  RAISE NOTICE '   - scripts/setup-admin-user.sql (for admin)';
  RAISE NOTICE '   - scripts/setup-demo-data.sql (for sample properties)';
END $$;