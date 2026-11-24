-- DARZZY Super Admin + Tailor Account Control + Customer Oversight
-- Run this AFTER the existing DARZZY base/super-admin/staff migrations.
-- This migration does NOT change the locked hero section.

create extension if not exists pgcrypto;

-- ================================================================
-- 1) Contact inquiries table (fixes the current dashboard warning)
-- ================================================================
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  mobile text not null,
  shop_name text not null default '',
  city text not null default '',
  message text,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_inquiries_status_idx
  on public.contact_inquiries(status);
create index if not exists contact_inquiries_created_at_idx
  on public.contact_inquiries(created_at desc);

alter table public.contact_inquiries enable row level security;

drop policy if exists public_submit_contact_inquiry on public.contact_inquiries;
create policy public_submit_contact_inquiry
on public.contact_inquiries
for insert to anon, authenticated
with check (status = 'new');

drop policy if exists admin_manage_contact_inquiries on public.contact_inquiries;
create policy admin_manage_contact_inquiries
on public.contact_inquiries
for all to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

drop trigger if exists contact_inquiries_set_updated_at on public.contact_inquiries;
create trigger contact_inquiries_set_updated_at
before update on public.contact_inquiries
for each row execute procedure public.set_updated_at();

-- ================================================================
-- 2) Make every new tailor registration appear as a Super Admin
--    notification. The existing business_applications table remains
--    the source of truth for Approve / Reject / Request Changes.
-- ================================================================
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text,
  type text not null default 'system',
  read boolean not null default false,
  target_user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists admin_notifications_created_idx
  on public.admin_notifications(created_at desc);

alter table public.admin_notifications enable row level security;

drop policy if exists super_admin_manage_notifications on public.admin_notifications;
drop policy if exists platform_manage_notifications on public.admin_notifications;
create policy super_admin_manage_notifications
on public.admin_notifications
for all to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

create or replace function public.notify_new_business_application()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_notifications(title, message, type)
  values (
    'New tailor registration',
    coalesce(nullif(new.shop_name,''), new.owner_name) || ' submitted a new account request.',
    'registration'
  );
  return new;
end;
$$;

drop trigger if exists business_application_admin_notification on public.business_applications;
create trigger business_application_admin_notification
after insert on public.business_applications
for each row execute procedure public.notify_new_business_application();

-- ================================================================
-- 3) Explicit Super Admin read access for complete tailor data.
--    Existing business-owner/staff policies remain unchanged.
-- ================================================================
drop policy if exists super_admin_customer_oversight on public.customers;
create policy super_admin_customer_oversight
on public.customers for select to authenticated
using (public.is_super_admin());

drop policy if exists super_admin_measurement_oversight on public.measurements;
create policy super_admin_measurement_oversight
on public.measurements for select to authenticated
using (public.is_super_admin());

drop policy if exists super_admin_order_oversight on public.orders;
create policy super_admin_order_oversight
on public.orders for select to authenticated
using (public.is_super_admin());

drop policy if exists super_admin_payment_oversight on public.payments;
create policy super_admin_payment_oversight
on public.payments for select to authenticated
using (public.is_super_admin());

drop policy if exists super_admin_appointment_oversight on public.appointments;
create policy super_admin_appointment_oversight
on public.appointments for select to authenticated
using (public.is_super_admin());

drop policy if exists super_admin_business_service_oversight on public.business_services;
create policy super_admin_business_service_oversight
on public.business_services for select to authenticated
using (public.is_super_admin());

-- These tables may only exist after the corresponding optional migrations.
-- Run the statements below only if those tables have already been created.
-- (The application UI backup also treats these as part of the full backup.)

-- ================================================================
-- 4) Useful indexes for Super Admin customer/date reporting
-- ================================================================
create index if not exists customers_business_created_idx
  on public.customers(business_id, created_at desc);
create index if not exists customers_business_last_visit_idx
  on public.customers(business_id, last_visit_date desc);
create index if not exists orders_business_created_idx
  on public.orders(business_id, created_at desc);
create index if not exists payments_business_created_idx
  on public.payments(business_id, created_at desc);

-- ================================================================
-- 5) Verification queries
-- ================================================================
select count(*) as pending_tailor_requests
from public.business_applications
where status = 'pending';

select
  b.id as business_id,
  b.shop_name,
  b.owner_name,
  b.account_status,
  count(c.id) as customer_count
from public.businesses b
left join public.customers c on c.business_id = b.id
group by b.id, b.shop_name, b.owner_name, b.account_status
order by customer_count desc, b.created_at desc;
