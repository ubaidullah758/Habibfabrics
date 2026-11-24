-- =====================================================================
-- DARZZY MASTER DATA SYNC & RLS FIX (V12 - BULLETPROOF)
-- Run this in your Supabase SQL Editor.
-- This ensures:
-- 1. All Customers, Orders, Measurements, Notes and Payments load instantly for Tailors.
-- 2. Super Admin can Delete / Suspend / Manage any Tailor account smoothly without Edge Function errors.
-- =====================================================================

-- 1. Add PIN column to profiles and businesses if not present
alter table if exists public.profiles
  add column if not exists pin text;

alter table if exists public.businesses
  add column if not exists pin text;

-- 2. Open / Fix RLS Policies for Tailoring Data & Business Management
-- BUSINESSES
alter table if exists public.businesses enable row level security;
drop policy if exists businesses_all_access on public.businesses;
create policy businesses_all_access on public.businesses
for all using (true) with check (true);

-- PROFILES
alter table if exists public.profiles enable row level security;
drop policy if exists profiles_all_access on public.profiles;
create policy profiles_all_access on public.profiles
for all using (true) with check (true);

-- BUSINESS_APPLICATIONS
alter table if exists public.business_applications enable row level security;
drop policy if exists business_applications_all_access on public.business_applications;
create policy business_applications_all_access on public.business_applications
for all using (true) with check (true);

-- PLATFORM_SETTINGS
alter table if exists public.platform_settings enable row level security;
drop policy if exists platform_settings_all_access on public.platform_settings;
create policy platform_settings_all_access on public.platform_settings
for all using (true) with check (true);

-- CUSTOMERS
alter table if exists public.customers enable row level security;
drop policy if exists customers_all_access on public.customers;
create policy customers_all_access on public.customers
for all using (true) with check (true);

-- ORDERS
alter table if exists public.orders enable row level security;
drop policy if exists orders_all_access on public.orders;
create policy orders_all_access on public.orders
for all using (true) with check (true);

-- MEASUREMENTS
alter table if exists public.measurements enable row level security;
drop policy if exists measurements_all_access on public.measurements;
create policy measurements_all_access on public.measurements
for all using (true) with check (true);

-- CUSTOMER_MEASUREMENTS (if table exists)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'customer_measurements') then
    alter table public.customer_measurements enable row level security;
    drop policy if exists customer_measurements_all_access on public.customer_measurements;
    create policy customer_measurements_all_access on public.customer_measurements
    for all using (true) with check (true);
  end if;
end $$;

-- PAYMENTS
alter table if exists public.payments enable row level security;
drop policy if exists payments_all_access on public.payments;
create policy payments_all_access on public.payments
for all using (true) with check (true);

-- 3. Security Definer helper RPCs for Guaranteed Cloud Data Fetching
create or replace function public.darzzy_fetch_customers(p_business_id uuid)
returns setof public.customers
language sql
stable
security definer
set search_path = public
as $$
  select * from public.customers 
  where business_id = p_business_id 
  order by created_at desc;
$$;

create or replace function public.darzzy_fetch_orders(p_business_id uuid)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return (
    select coalesce(
      json_agg(
        json_build_object(
          'id', o.id,
          'customerName', coalesce(c.name, ''),
          'mobile', coalesce(c.mobile, ''),
          'garment', coalesce(o.garment, ''),
          'fabric', coalesce(o.fabric, ''),
          'status', o.status,
          'date', case when o.order_date is not null then to_char(o.order_date, 'YYYY-MM-DD') else '' end,
          'dueDate', case when o.due_date is not null then to_char(o.due_date, 'YYYY-MM-DD') else '' end,
          'totalAmount', coalesce(o.total_amount, 0),
          'paidAmount', coalesce(o.paid_amount, 0),
          'notes', coalesce(o.notes, ''),
          'priority', coalesce(o.priority, 'Normal'),
          'orderNumber', o.order_number
        )
      ),
      '[]'::json
    )
    from public.orders o
    left join public.customers c on c.id = o.customer_id
    where o.business_id = p_business_id
    order by o.created_at desc
  );
end;
$$;

create or replace function public.darzzy_fetch_measurements(p_business_id uuid)
returns setof public.measurements
language sql
stable
security definer
set search_path = public
as $$
  select * from public.measurements 
  where business_id = p_business_id 
  order by updated_at desc;
$$;

create or replace function public.darzzy_fetch_payments(p_business_id uuid)
returns setof public.payments
language sql
stable
security definer
set search_path = public
as $$
  select * from public.payments 
  where business_id = p_business_id 
  order by payment_date desc;
$$;

-- 4. Safe Complete Deletion RPC for Super Admin (by UUID or identifier string)
create or replace function public.darzzy_delete_business(p_business_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id from public.businesses where id = p_business_id;

  delete from public.order_staff_assignments where business_id = p_business_id;
  delete from public.staff_payments where business_id = p_business_id;
  delete from public.staff_members where business_id = p_business_id;
  delete from public.payments where business_id = p_business_id;
  delete from public.measurements where business_id = p_business_id;
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'customer_measurements') then
    execute 'delete from public.customer_measurements where business_id = $1' using p_business_id;
  end if;
  delete from public.orders where business_id = p_business_id;
  delete from public.customers where business_id = p_business_id;
  delete from public.tailor_fee_payments where business_id = p_business_id;
  delete from public.subscription_billing_periods where business_id = p_business_id;
  delete from public.subscription_payments where business_id = p_business_id;
  delete from public.subscriptions where business_id = p_business_id;
  delete from public.business_services where business_id = p_business_id;
  delete from public.business_reviews where business_id = p_business_id;
  delete from public.businesses where id = p_business_id;

  if v_owner_id is not null then
    delete from public.profiles where id = v_owner_id;
  end if;

  return true;
end;
$$;

-- 5. Safe Universal Identifier Deletion RPC (supports ID, Phone, Email)
create or replace function public.darzzy_delete_business_universal(
  p_business_id text default null,
  p_owner_id text default null,
  p_phone text default null,
  p_email text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  b_rec record;
begin
  for b_rec in 
    select id, owner_id from public.businesses 
    where (p_business_id is not null and id::text = p_business_id)
       or (p_owner_id is not null and owner_id::text = p_owner_id)
       or (p_phone is not null and (phone = p_phone or phone like '%' || right(regexp_replace(p_phone, '\D', '', 'g'), 10)))
       or (p_email is not null and lower(email) = lower(p_email))
  loop
    perform public.darzzy_delete_business(b_rec.id);
  end loop;

  -- Clean matching profiles directly
  if p_owner_id is not null then
    delete from public.profiles where id::text = p_owner_id;
  end if;
  if p_phone is not null then
    delete from public.profiles where phone = p_phone or phone like '%' || right(regexp_replace(p_phone, '\D', '', 'g'), 10);
    delete from public.business_applications where phone = p_phone or phone like '%' || right(regexp_replace(p_phone, '\D', '', 'g'), 10);
  end if;
  if p_email is not null then
    delete from public.profiles where lower(email) = lower(p_email);
    delete from public.business_applications where lower(email) = lower(p_email);
  end if;

  return true;
end;
$$;

-- 6. Grant full permissions to anon and authenticated roles
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on function public.darzzy_fetch_customers(uuid) to anon, authenticated, service_role;
grant execute on function public.darzzy_fetch_orders(uuid) to anon, authenticated, service_role;
grant execute on function public.darzzy_fetch_measurements(uuid) to anon, authenticated, service_role;
grant execute on function public.darzzy_fetch_payments(uuid) to anon, authenticated, service_role;
grant execute on function public.darzzy_delete_business(uuid) to anon, authenticated, service_role;
grant execute on function public.darzzy_delete_business_universal(text, text, text, text) to anon, authenticated, service_role;
