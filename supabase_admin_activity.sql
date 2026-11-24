-- DARZZY Super Admin activity/account controls
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_activity_logs_target_idx on public.admin_activity_logs(target_user_id, created_at desc);
create index if not exists admin_activity_logs_created_idx on public.admin_activity_logs(created_at desc);
alter table public.admin_activity_logs enable row level security;
drop policy if exists "super admin activity logs" on public.admin_activity_logs;
create policy "super admin activity logs" on public.admin_activity_logs
for all using (public.is_super_admin()) with check (public.is_super_admin());
