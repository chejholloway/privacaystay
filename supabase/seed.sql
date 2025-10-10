-- Seed data for local development
-- This runs automatically when you reset the database

-- Create invite codes
INSERT INTO invite_codes (code, max_uses, current_uses, is_active, expires_at)
VALUES 
  ('ADMIN2024', 10, 0, true, NULL),
  ('DEMO2024', 50, 0, true, NULL),
  ('HOST2024', 20, 0, true, NULL),
  ('UNLIMITED', 999, 0, true, NULL)
ON CONFLICT (code) DO UPDATE SET
  is_active = true,
  expires_at = NULL;

-- The rest of the demo data will be created when users sign up
-- This ensures we have invite codes available immediately