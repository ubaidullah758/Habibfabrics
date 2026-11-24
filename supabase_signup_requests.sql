-- DARZZY public business account request workflow
-- Run this AFTER supabase_schema.sql.

create table if not exists public.business_applications (
  id uuid primary key default gen_random_uuid(),
  shop_name text not null default '',
  owner_name text not null,
  phone text not null,
  email text,
  city text not null default '',
  shop_address text,
  logo_data_url text,
  password_ciphertext text,
  password_iv text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists business_applications_status_idx
on public.business_applications(status);

create index if not exists business_applications_created_at_idx
on public.business_applications(created_at desc);

alter table public.business_applications enable row level security;

-- Anyone can submit a registration request, but only these request fields are writable by the public.
drop policy if exists public_submit_business_application on public.business_applications;
create policy public_submit_business_application
on public.business_applications
for insert
to anon, authenticated
with check (
  status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
);

-- Only Super Admins can view and manage submitted applications.
drop policy if exists admin_manage_business_applications on public.business_applications;
create policy admin_manage_business_applications
on public.business_applications
for all
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- Keep updated_at current.
drop trigger if exists business_applications_set_updated_at on public.business_applications;
create trigger business_applications_set_updated_at
before update on public.business_applications
for each row execute procedure public.set_updated_at();
