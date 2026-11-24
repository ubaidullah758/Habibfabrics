-- =====================================================================
-- DARZZY MASTER DATABASE AUDIT & ZERO-RECURSION RLS FIX (V9 - BULLETPROOF)
-- =====================================================================

-- 1. DROP ALL OLD/CONFLICTING POLICIES TO PREVENT RECURSION
do $$
declare
  r record;
begin
  for r in (
    select schemaname, tablename, policyname 
    from pg_policies 
    where schemaname = 'public' 
      and tablename in (
        'businesses', 'profiles', 'customers', 'measurements', 
        'customer_measurements', 'orders', 'payments', 'staff_members', 
        'order_staff_assignments', 'staff_payments', 'inventory_items', 
        'catalog_items', 'business_applications', 'subscriptions', 
        'subscription_payments', 'subscription_billing_periods', 'platform_settings'
      )
  ) loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 2. SECURITY DEFINER HELPER FUNCTIONS (RLS Bypassed Inside Functions to Prevent Any Recursion)
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role::text = 'super_admin'
  )
  or (auth.jwt() ->> 'email') in ('admin@darzzy.com', 'superadmin@darzzy.com')
  or exists (
    select 1
    from public.platform_settings
    where key = 'super_admin_emails'
      and value like '%' || coalesce(auth.jwt() ->> 'email', '____never____') || '%'
  );
$$;

create or replace function public.get_my_owned_business_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.businesses where owner_id = auth.uid();
$$;

create or replace function public.get_my_staff_business_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select business_id from public.staff_members where auth_user_id = auth.uid() and active = true;
$$;

create or replace function public.get_my_business_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.businesses where owner_id = auth.uid()
  union
  select business_id from public.staff_members where auth_user_id = auth.uid() and active = true;
$$;

create or replace function public.current_business_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.businesses where owner_id = auth.uid() limit 1;
$$;

-- 3. GRANT PERMISSIONS
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

-- 4. BUSINESSES TABLE POLICIES (Zero Recursion via SECURITY DEFINER)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'businesses') then
    alter table public.businesses enable row level security;

    create policy businesses_select_clean on public.businesses
    for select using (
      public.is_super_admin()
      or owner_id = auth.uid()
      or public_profile = true
      or id in (select public.get_my_staff_business_ids())
    );

    create policy businesses_write_clean on public.businesses
    for all using (
      public.is_super_admin()
      or owner_id = auth.uid()
    )
    with check (
      public.is_super_admin()
      or owner_id = auth.uid()
    );
  end if;
end $$;

-- 5. PROFILES TABLE POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'profiles') then
    alter table public.profiles enable row level security;

    create policy profiles_clean on public.profiles
    for all using (
      public.is_super_admin()
      or id = auth.uid()
    )
    with check (
      public.is_super_admin()
      or id = auth.uid()
    );
  end if;
end $$;

-- 6. CUSTOMERS TABLE POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'customers') then
    alter table public.customers enable row level security;

    create policy customers_clean on public.customers
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;
end $$;

-- 7. MEASUREMENTS TABLE POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'measurements') then
    alter table public.measurements enable row level security;

    create policy measurements_clean on public.measurements
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'customer_measurements') then
    alter table public.customer_measurements enable row level security;

    create policy customer_measurements_clean on public.customer_measurements
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;
end $$;

-- 8. ORDERS TABLE POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'orders') then
    alter table public.orders enable row level security;

    create policy orders_clean on public.orders
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;
end $$;

-- 9. PAYMENTS TABLE POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'payments') then
    alter table public.payments enable row level security;

    create policy payments_clean on public.payments
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;
end $$;

-- 10. STAFF & ASSIGNMENTS TABLE POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'staff_members') then
    alter table public.staff_members enable row level security;

    create policy staff_members_clean on public.staff_members
    for all using (
      public.is_super_admin()
      or auth_user_id = auth.uid()
      or business_id in (select public.get_my_owned_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_owned_business_ids())
    );
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'order_staff_assignments') then
    alter table public.order_staff_assignments enable row level security;

    create policy order_staff_assignments_clean on public.order_staff_assignments
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'staff_payments') then
    alter table public.staff_payments enable row level security;

    create policy staff_payments_clean on public.staff_payments
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;
end $$;

-- 11. INVENTORY & CATALOG POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'inventory_items') then
    alter table public.inventory_items enable row level security;

    create policy inventory_items_clean on public.inventory_items
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'catalog_items') then
    alter table public.catalog_items enable row level security;

    create policy catalog_items_clean on public.catalog_items
    for all using (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    )
    with check (
      public.is_super_admin()
      or business_id in (select public.get_my_business_ids())
    );
  end if;
end $$;

-- 12. PLATFORM SETTINGS & APPLICATIONS POLICIES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'business_applications') then
    alter table public.business_applications enable row level security;

    create policy business_applications_clean on public.business_applications
    for all using (true)
    with check (true);
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'platform_settings') then
    alter table public.platform_settings enable row level security;

    create policy platform_settings_clean on public.platform_settings
    for all using (true)
    with check (public.is_super_admin());
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'subscriptions') then
    alter table public.subscriptions enable row level security;

    create policy subscriptions_clean on public.subscriptions
    for all using (public.is_super_admin() or business_id in (select public.get_my_business_ids()))
    with check (public.is_super_admin());
  end if;
end $$;

-- 13. REFRESH SCHEMA CACHE
notify pgrst, 'reload schema';
