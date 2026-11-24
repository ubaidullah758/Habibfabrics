-- DARZZY Super Admin platform administration upgrade
-- Run AFTER the existing DARZZY schema/migrations.
-- No customer/order/measurement tables are changed.

create table if not exists public.tailor_fee_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  month_start date not null,
  monthly_fee numeric(12,2) not null default 0,
  status text not null default 'unpaid' check (status in ('paid','unpaid')),
  paid_at timestamptz,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(business_id, month_start)
);
create index if not exists tailor_fee_payments_month_idx on public.tailor_fee_payments(month_start,status);
create index if not exists tailor_fee_payments_business_idx on public.tailor_fee_payments(business_id,month_start desc);
alter table public.tailor_fee_payments enable row level security;
drop policy if exists super_admin_manage_tailor_fees on public.tailor_fee_payments;
create policy super_admin_manage_tailor_fees on public.tailor_fee_payments for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop trigger if exists tailor_fee_payments_set_updated_at on public.tailor_fee_payments;
create trigger tailor_fee_payments_set_updated_at before update on public.tailor_fee_payments for each row execute procedure public.set_updated_at();

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text,
  type text not null default 'system',
  read boolean not null default false,
  target_user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists admin_notifications_created_idx on public.admin_notifications(created_at desc);
alter table public.admin_notifications enable row level security;
drop policy if exists super_admin_manage_notifications on public.admin_notifications;
create policy super_admin_manage_notifications on public.admin_notifications for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create table if not exists public.admin_permissions (
  admin_id uuid primary key references public.profiles(id) on delete cascade,
  permissions jsonb not null default '{"manage_tailors":true,"manage_fees":true,"view_reports":true,"manage_users":true,"view_activity":true,"manage_settings":false}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.admin_permissions enable row level security;
drop policy if exists super_admin_manage_permissions on public.admin_permissions;
create policy super_admin_manage_permissions on public.admin_permissions for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());


create table if not exists public.platform_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
drop policy if exists super_admin_manage_platform_settings on public.platform_settings;
create policy super_admin_manage_platform_settings on public.platform_settings for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

alter table public.profiles add column if not exists force_password_change boolean not null default false;
alter table public.profiles add column if not exists last_login_at timestamptz;

-- Record logins without exposing auth.users to the frontend.
create or replace function public.record_last_login()
returns void language sql security definer set search_path=public as $$
  update public.profiles set last_login_at=now() where id=auth.uid();
$$;
revoke all on function public.record_last_login() from public;
grant execute on function public.record_last_login() to authenticated;

-- New public registration -> visible Super Admin notification.
create or replace function public.notify_new_business_application()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.admin_notifications(title,message,type)
  values ('New tailor registration', coalesce(new.shop_name,new.owner_name)||' submitted a new account request.', 'registration');
  return new;
end;
$$;
drop trigger if exists business_application_admin_notification on public.business_applications;
create trigger business_application_admin_notification after insert on public.business_applications for each row execute procedure public.notify_new_business_application();

insert into public.platform_settings(key,value) values
('support_whatsapp',''),('support_email',''),('default_monthly_fee','0'),('due_day','10'),('grace_period_days','3'),('require_admin_approval','true'),('registrations_enabled','true'),('password_min_length','8'),('session_timeout_minutes','60')
on conflict (key) do nothing;

alter table public.businesses add column if not exists fee_plan text not null default 'Standard';

-- Platform admin role/permission helpers. Super Admin has all permissions; staff admins use admin_permissions.
create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role in ('super_admin','staff') and account_status='active');
$$;
create or replace function public.has_admin_permission(permission_key text)
returns boolean language sql stable security definer set search_path=public as $$
  select case
    when exists(select 1 from public.profiles where id=auth.uid() and role='super_admin' and account_status='active') then true
    else coalesce((select (permissions ->> permission_key)::boolean from public.admin_permissions where admin_id=auth.uid()), false)
  end;
$$;

-- Replace Super Admin-only policies with permission-aware platform admin policies.
drop policy if exists profiles_self_or_admin on public.profiles;
create policy profiles_self_or_platform_admin on public.profiles for all using (id=auth.uid() or public.has_admin_permission('manage_users')) with check (id=auth.uid() or public.has_admin_permission('manage_users'));

drop policy if exists businesses_owner_or_admin on public.businesses;
create policy businesses_owner_or_platform_admin on public.businesses for all using (owner_id=auth.uid() or public.has_admin_permission('manage_tailors')) with check (owner_id=auth.uid() or public.has_admin_permission('manage_tailors'));

drop policy if exists super_admin_manage_tailor_fees on public.tailor_fee_payments;
create policy platform_manage_tailor_fees on public.tailor_fee_payments for all to authenticated using (public.has_admin_permission('manage_fees')) with check (public.has_admin_permission('manage_fees'));

drop policy if exists super_admin_manage_notifications on public.admin_notifications;
create policy platform_manage_notifications on public.admin_notifications for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists super_admin_manage_permissions on public.admin_permissions;
create policy super_admin_manage_permissions on public.admin_permissions for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists super_admin_manage_platform_settings on public.platform_settings;
create policy platform_manage_settings on public.platform_settings for all to authenticated using (public.has_admin_permission('manage_settings')) with check (public.has_admin_permission('manage_settings'));

-- Activity logs: admins can read; only admins can write, while the UI records the actor id.
drop policy if exists "super admin activity logs" on public.admin_activity_logs;
create policy platform_activity_logs on public.admin_activity_logs for all to authenticated using (public.has_admin_permission('view_activity')) with check (public.has_admin_permission('view_activity'));

-- Staff admins can view the platform console; write operations remain permission-gated in Edge Functions/RLS.
drop policy if exists admin_manage_business_applications on public.business_applications;
create policy platform_view_business_applications on public.business_applications for select to authenticated using (public.is_platform_admin());
create policy platform_manage_business_applications on public.business_applications for update to authenticated using (public.has_admin_permission('manage_tailors')) with check (public.has_admin_permission('manage_tailors'));

-- Split fee read/write access so reporting is possible without granting billing mutation permission.
drop policy if exists platform_manage_tailor_fees on public.tailor_fee_payments;
create policy platform_view_tailor_fees on public.tailor_fee_payments for select to authenticated using (public.is_platform_admin());
create policy platform_write_tailor_fees on public.tailor_fee_payments for insert to authenticated with check (public.has_admin_permission('manage_fees'));
create policy platform_update_tailor_fees on public.tailor_fee_payments for update to authenticated using (public.has_admin_permission('manage_fees')) with check (public.has_admin_permission('manage_fees'));

-- Activity logs are visible to platform admins; direct writes require activity permission. Edge Functions use service role.
drop policy if exists platform_activity_logs on public.admin_activity_logs;
create policy platform_view_activity_logs on public.admin_activity_logs for select to authenticated using (public.is_platform_admin());
create policy platform_insert_activity_logs on public.admin_activity_logs for insert to authenticated with check (public.has_admin_permission('view_activity'));

-- Split profile/business access: platform admins can read for oversight; mutations remain permission-gated.
drop policy if exists profiles_self_or_platform_admin on public.profiles;
create policy profiles_self_or_platform_admin_select on public.profiles for select using (id=auth.uid() or public.is_platform_admin());
create policy profiles_self_or_platform_admin_insert on public.profiles for insert with check (id=auth.uid() or public.has_admin_permission('manage_users'));
create policy profiles_self_or_platform_admin_update on public.profiles for update using (id=auth.uid() or public.has_admin_permission('manage_users')) with check (id=auth.uid() or public.has_admin_permission('manage_users'));
create policy profiles_self_or_platform_admin_delete on public.profiles for delete using (public.has_admin_permission('manage_users'));

drop policy if exists businesses_owner_or_platform_admin on public.businesses;
create policy businesses_owner_or_platform_admin_select on public.businesses for select using (owner_id=auth.uid() or public.is_platform_admin());
create policy businesses_owner_or_platform_admin_insert on public.businesses for insert with check (owner_id=auth.uid() or public.has_admin_permission('manage_tailors'));
create policy businesses_owner_or_platform_admin_update on public.businesses for update using (owner_id=auth.uid() or public.has_admin_permission('manage_tailors')) with check (owner_id=auth.uid() or public.has_admin_permission('manage_tailors'));
create policy businesses_owner_or_platform_admin_delete on public.businesses for delete using (public.has_admin_permission('manage_tailors'));

-- Permission records are visible to platform admins, but only Super Admin can mutate them.
drop policy if exists super_admin_manage_permissions on public.admin_permissions;
create policy platform_view_permissions on public.admin_permissions for select to authenticated using (public.is_platform_admin());
create policy super_admin_write_permissions on public.admin_permissions for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists platform_manage_settings on public.platform_settings;
create policy platform_view_settings on public.platform_settings for select to authenticated using (public.is_platform_admin());
create policy super_admin_write_settings on public.platform_settings for insert to authenticated with check (public.has_admin_permission('manage_settings'));
create policy super_admin_update_settings on public.platform_settings for update to authenticated using (public.has_admin_permission('manage_settings')) with check (public.has_admin_permission('manage_settings'));
insert into public.platform_settings(key,value) values ('darzzy_logo_url','') on conflict (key) do nothing;
