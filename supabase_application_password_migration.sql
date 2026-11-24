-- Run this if business_applications already exists from an earlier migration.
-- New requests use encrypted password fields only; plaintext passwords are never stored.
alter table public.business_applications
  add column if not exists password_ciphertext text,
  add column if not exists password_iv text;

-- Existing pending applications created before this feature will have NULL password fields.
-- Super Admin approval will ask for a new initial password for those older requests.
