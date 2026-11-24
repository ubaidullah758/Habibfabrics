-- DARZZY: Super Admin Digital Shop Controls
-- Safe to run on an existing DARZZY Supabase database.
-- These fields are already part of the base schema, but IF NOT EXISTS keeps this migration safe.

alter table public.businesses add column if not exists public_profile boolean not null default false;
alter table public.businesses add column if not exists is_verified boolean not null default false;
alter table public.businesses add column if not exists is_featured boolean not null default false;
alter table public.businesses add column if not exists profile_picture_url text;
alter table public.businesses add column if not exists business_logo_url text;
alter table public.businesses add column if not exists cover_image_url text;
alter table public.businesses add column if not exists tagline text;
alter table public.businesses add column if not exists business_description text;
alter table public.businesses add column if not exists brand_information text;
alter table public.businesses add column if not exists service_area text;
alter table public.businesses add column if not exists lat double precision;
alter table public.businesses add column if not exists lng double precision;
alter table public.businesses add column if not exists working_hours jsonb not null default '{}'::jsonb;
alter table public.businesses add column if not exists services_offered jsonb not null default '[]'::jsonb;
alter table public.businesses add column if not exists specialties jsonb not null default '[]'::jsonb;
alter table public.businesses add column if not exists price_range text;

-- Super Admin already receives full manage_tailors access through the existing
-- permission-aware businesses policies in supabase_super_admin_upgrade.sql.
-- This policy is only a safety fallback for databases where that upgrade was not applied.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='businesses' and policyname='super_admin_manage_digital_shop'
  ) then
    create policy super_admin_manage_digital_shop on public.businesses
      for all to authenticated
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;
end $$;

-- Helpful index for the public directory.
create index if not exists businesses_public_directory_idx
  on public.businesses(public_profile, account_status, is_featured, shop_name);
