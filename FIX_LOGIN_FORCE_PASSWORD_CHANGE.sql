-- DARZZY login fix
-- Run once in Supabase SQL Editor if profiles.force_password_change is missing.
alter table public.profiles
  add column if not exists force_password_change boolean not null default false;

-- Optional verification:
-- select column_name, data_type, column_default
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'profiles'
--   and column_name = 'force_password_change';
