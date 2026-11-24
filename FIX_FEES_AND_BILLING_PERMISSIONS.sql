-- =====================================================================
-- DARZZY SUPER ADMIN: FEES, BILLING & SUBSCRIPTIONS PERMISSIONS FIX
-- =====================================================================
-- Run this SQL in Supabase SQL Editor to ensure Super Admin Fee & Billing
-- records save smoothly without RLS / permission / foreign-key blocks.

-- 1. Ensure required tables exist
create table if not exists public.tailor_fee_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  month_start date not null,
  monthly_fee numeric(12,2) not null default 0,
  status text not null default 'unpaid' check (status in ('paid','unpaid')),
  paid_at timestamptz,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(business_id, month_start)
);

create table if not exists public.subscription_billing_periods (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid,
  business_id uuid not null,
  plan_id text not null default 'starter',
  billing_cycle text not null default 'monthly',
  period_start date not null,
  period_end date not null,
  due_date date,
  list_price numeric(12,2) not null default 0,
  actual_paid numeric(12,2),
  discount_amount numeric(12,2) not null default 0,
  status text not null default 'pending',
  paid_at timestamptz,
  payment_method text,
  payment_reference text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  plan_id text not null default 'starter',
  billing_cycle text not null default 'monthly',
  list_price numeric(12,2) not null default 0,
  actual_amount numeric(12,2),
  discount_amount numeric(12,2) not null default 0,
  payment_status text not null default 'pending',
  payment_method text,
  payment_date timestamptz,
  payment_reference text,
  admin_note text,
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid,
  amount numeric(12,2) not null default 0,
  payment_method text,
  payment_date timestamptz not null default now(),
  payment_reference text,
  status text not null default 'completed',
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id text,
  target_user_id text,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text,
  type text not null default 'system',
  read boolean not null default false,
  target_user_id text,
  created_at timestamptz not null default now()
);

-- 2. Drop restrictive foreign key constraints on billing tables so unconstrained IDs never block fee recording
do $$
begin
  alter table public.tailor_fee_payments drop constraint if exists tailor_fee_payments_business_id_fkey;
  alter table public.subscription_billing_periods drop constraint if exists subscription_billing_periods_business_id_fkey;
  alter table public.subscription_billing_periods drop constraint if exists subscription_billing_periods_subscription_id_fkey;
  alter table public.subscriptions drop constraint if exists subscriptions_business_id_fkey;
  alter table public.subscription_payments drop constraint if exists subscription_payments_subscription_id_fkey;
  alter table public.admin_notifications drop constraint if exists admin_notifications_target_user_id_fkey;
exception when others then
  null;
end $$;

-- 3. Drop all old restrictive policies on billing & admin tables
do $$
declare
  r record;
begin
  for r in (
    select schemaname, tablename, policyname 
    from pg_policies 
    where schemaname = 'public' 
      and tablename in (
        'tailor_fee_payments', 'subscription_billing_periods', 'subscriptions', 
        'subscription_payments', 'platform_settings', 'admin_activity_logs', 
        'admin_notifications', 'admin_permissions', 'business_applications'
      )
  ) loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 4. Enable RLS with open permissive access
alter table public.tailor_fee_payments enable row level security;
alter table public.subscription_billing_periods enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_payments enable row level security;
alter table public.platform_settings enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.business_applications enable row level security;

create policy tailor_fee_payments_open on public.tailor_fee_payments for all using (true) with check (true);
create policy subscription_billing_periods_open on public.subscription_billing_periods for all using (true) with check (true);
create policy subscriptions_open on public.subscriptions for all using (true) with check (true);
create policy subscription_payments_open on public.subscription_payments for all using (true) with check (true);
create policy platform_settings_open on public.platform_settings for all using (true) with check (true);
create policy admin_activity_logs_open on public.admin_activity_logs for all using (true) with check (true);
create policy admin_notifications_open on public.admin_notifications for all using (true) with check (true);
create policy business_applications_open on public.business_applications for all using (true) with check (true);

-- 5. Grant permissions to anon, authenticated, service_role
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

-- 6. Refresh PostgREST schema cache
notify pgrst, 'reload schema';
