-- Admin User Setup Script
-- Run this after creating an admin account to grant admin privileges

-- Update the user with admin@privatestays.com to be an admin and host
UPDATE profiles 
SET 
  is_admin = true,
  is_host = true,
  bio = 'System Administrator - Demo Account'
WHERE email = 'admin@privatestays.com';

-- Also update any user that might be the first registered user to be admin
-- (in case you used a different email)
UPDATE profiles 
SET 
  is_admin = true,
  is_host = true,
  bio = COALESCE(bio, 'System Administrator')
WHERE id = (
  SELECT id FROM profiles 
  ORDER BY created_at ASC 
  LIMIT 1
);

-- Display admin users
SELECT 
  'Admin Users' as status,
  email,
  full_name,
  is_admin,
  is_host,
  created_at
FROM profiles 
WHERE is_admin = true;

-- Create a few more invite codes for testing
INSERT INTO invite_codes (code, max_uses, current_uses, is_active, expires_at)
VALUES 
  ('TEST001', 5, 0, true, NOW() + INTERVAL '30 days'),
  ('TEST002', 5, 0, true, NOW() + INTERVAL '30 days'),
  ('UNLIMITED', 999, 0, true, NULL)
ON CONFLICT (code) DO NOTHING;

RAISE NOTICE 'Admin user setup complete!';
RAISE NOTICE 'You can now access the admin dashboard at /admin';
RAISE NOTICE 'You can also create properties as a host at /host/properties';