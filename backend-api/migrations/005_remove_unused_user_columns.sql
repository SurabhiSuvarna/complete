-- Drop legacy user columns that are no longer required by the app
-- This migration is idempotent: it will not error if columns/indexes do not exist.

-- Remove legacy columns (preserve phone_number)
ALTER TABLE users
  DROP COLUMN IF EXISTS last_login_at,
  DROP COLUMN IF EXISTS contact_email,
  DROP COLUMN IF EXISTS profile_completed,
  DROP COLUMN IF EXISTS password_hash;

-- Note: `phone_number` is used by the application (profile completion) and should be preserved.
-- Keeping the `ux_users_phone_number` index intact to avoid breaking existing checks or references.
-- Clean up related indexes (if any) - none to drop here.


-- Note: If you want to restore any of these columns later, create a new migration
-- that adds them back with the appropriate types and constraints.
