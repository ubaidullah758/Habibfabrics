-- =====================================================================
-- DARZZY SQL FIX: Fix Customer and Workshop Row-Level Security (RLS)
-- Run this in your Supabase SQL Editor to resolve:
-- "new row violates row-level security policy for table customers"
-- =====================================================================

-- 1. Ensure current_business_id() resolves for all valid roles (Owner, Manager, Staff)
create or replace function public.current_business_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select id from public.businesses where owner_id = auth.uid() and account_status = 'active' limit 1),
    (select business_id from public.staff_members where auth_user_id = auth.uid() and active = true limit 1),
    (select id from public.businesses where owner_id = auth.uid() limit 1)
  );
$$;

-- 2. Grant proper permissions to authenticated and service roles
grant usage on schema public to authenticated, anon;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;

-- 3. CUSTOMERS TABLE: Fix RLS Policies for INSERT / UPDATE / SELECT / DELETE
alter table public.customers enable row level security;

drop policy if exists customers_business_access on public.customers;
drop policy if exists customers_staff_select on public.customers;
drop policy if exists super_admin_customer_oversight on public.customers;

create policy customers_business_access on public.customers
for all using (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = customers.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = customers.business_id and s.auth_user_id = auth.uid() and s.active = true)
)
with check (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = customers.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = customers.business_id and s.auth_user_id = auth.uid() and s.active = true)
);

-- 4. MEASUREMENTS TABLE: Fix RLS Policies
alter table public.measurements enable row level security;

drop policy if exists measurements_business_access on public.measurements;

create policy measurements_business_access on public.measurements
for all using (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = measurements.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = measurements.business_id and s.auth_user_id = auth.uid() and s.active = true)
)
with check (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = measurements.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = measurements.business_id and s.auth_user_id = auth.uid() and s.active = true)
);

-- 5. ORDERS TABLE: Fix RLS Policies
alter table public.orders enable row level security;

drop policy if exists orders_business_access on public.orders;

create policy orders_business_access on public.orders
for all using (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = orders.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = orders.business_id and s.auth_user_id = auth.uid() and s.active = true)
)
with check (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = orders.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = orders.business_id and s.auth_user_id = auth.uid() and s.active = true)
);

-- 6. PAYMENTS TABLE: Fix RLS Policies
alter table public.payments enable row level security;

drop policy if exists payments_business_access on public.payments;

create policy payments_business_access on public.payments
for all using (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = payments.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = payments.business_id and s.auth_user_id = auth.uid() and s.active = true)
)
with check (
  public.is_super_admin()
  or business_id = public.current_business_id()
  or exists (select 1 from public.businesses b where b.id = payments.business_id and b.owner_id = auth.uid())
  or exists (select 1 from public.staff_members s where s.business_id = payments.business_id and s.auth_user_id = auth.uid() and s.active = true)
);

-- 7. Refresh Schema Cache
notify pgrst, 'reload schema';
