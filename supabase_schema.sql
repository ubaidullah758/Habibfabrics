-- DARZZY Supabase foundation
-- Run this entire file in Supabase SQL Editor.
-- Passwords are NEVER stored here; Supabase Auth handles passwords.

create extension if not exists pgcrypto;

create type public.app_role as enum ('super_admin','business_owner','staff');
create type public.account_status as enum ('active','blocked','suspended');
create type public.order_status as enum ('Pending','Completed');
create type public.payment_method as enum ('Cash','EasyPaisa','JazzCash','Bank Transfer');
create type public.payment_status as enum ('Settled','Partial Advance','Advance Deposit');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'business_owner',
  account_status public.account_status not null default 'active',
  display_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  account_status public.account_status not null default 'active',
  shop_name text not null default '',
  owner_name text not null default '',
  profile_picture_url text,
  business_logo_url text,
  cover_image_url text,
  phone text,
  whatsapp text,
  email text not null default '',
  shop_address text,
  city text,
  area text,
  lat double precision,
  lng double precision,
  service_area text,
  working_hours jsonb not null default '{}'::jsonb,
  business_description text,
  brand_information text,
  services_offered jsonb not null default '[]'::jsonb,
  specialties jsonb not null default '[]'::jsonb,
  price_range text,
  portfolio jsonb not null default '[]'::jsonb,
  public_profile boolean not null default false,
  is_verified boolean not null default false,
  is_featured boolean not null default false,
  tagline text,
  default_unit text not null default 'Inches',
  rating numeric(3,2) not null default 0,
  review_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.business_services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  mobile text not null,
  email text,
  gender text,
  address text,
  city text,
  tag text not null default 'Regular',
  notes jsonb not null default '[]'::jsonb,
  order_count integer not null default 0,
  last_visit_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_business_id_idx on public.customers(business_id);
create index customers_mobile_idx on public.customers(mobile);

create table public.measurements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  garment_type text not null,
  unit text not null default 'Inches',
  values jsonb not null default '{}'::jsonb,
  notes text,
  updated_by text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index measurements_customer_id_idx on public.measurements(customer_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  garment text not null,
  fabric text,
  status public.order_status not null default 'Pending',
  order_date timestamptz not null default now(),
  due_date timestamptz,
  total_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  priority text not null default 'Normal',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_business_id_idx on public.orders(business_id);
create index orders_customer_id_idx on public.orders(customer_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  payment_date timestamptz not null default now(),
  amount numeric(12,2) not null default 0,
  method public.payment_method not null,
  status public.payment_status not null,
  note text,
  created_at timestamptz not null default now()
);
create index payments_business_id_idx on public.payments(business_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  type text not null,
  title text not null,
  message text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.notification_preferences (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  new_order boolean not null default true,
  order_status_updates boolean not null default true,
  customer_messages boolean not null default true,
  payment_notifications boolean not null default true,
  appointment_reminders boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  title text not null,
  appointment_at timestamptz not null,
  notes text,
  status text not null default 'Scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatic profile row after Supabase Auth signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'owner_name', new.email),
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_business_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.businesses where owner_id = auth.uid() limit 1;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin' and account_status = 'active'
  );
$$;

-- Generic updated_at trigger.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','businesses','customers','measurements','orders','appointments','notification_preferences'] loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute procedure public.set_updated_at()', t, t);
  end loop;
end $$;

-- RLS
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_services enable row level security;
alter table public.customers enable row level security;
alter table public.measurements enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.appointments enable row level security;

create policy profiles_self_or_admin on public.profiles
for all using (id = auth.uid() or public.is_super_admin())
with check (id = auth.uid() or public.is_super_admin());

create policy businesses_owner_or_admin on public.businesses
for all using (owner_id = auth.uid() or public.is_super_admin())
with check (owner_id = auth.uid() or public.is_super_admin());

create policy services_business_access on public.business_services
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy customers_business_access on public.customers
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy measurements_business_access on public.measurements
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy orders_business_access on public.orders
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy payments_business_access on public.payments
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy notifications_business_access on public.notifications
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy notification_prefs_business_access on public.notification_preferences
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

create policy appointments_business_access on public.appointments
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

-- Public Find Tailors access: only explicitly published businesses are visible.
create policy public_published_businesses on public.businesses
for select using (public_profile = true and account_status = 'active'::public.account_status);

-- Storage buckets. Create buckets manually if your project rejects storage DDL.
insert into storage.buckets (id, name, public) values
  ('business-assets', 'business-assets', true)
on conflict (id) do nothing;

-- NOTE: Admin actions that require privileged Auth operations (creating users,
-- blocking/unblocking Auth users, password resets) must run server-side with
-- the Supabase service-role key. NEVER put the service-role key in the React app.
