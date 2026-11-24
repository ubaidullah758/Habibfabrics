-- DARZZY Platform Recovery / Backup Layer (Storage-backed snapshots)
-- Application-level backups for DARZZY data. Actual snapshot JSON files are stored
-- in the private Supabase Storage bucket `platform-backups`; the database keeps
-- only backup metadata and the Storage object path.

create table if not exists public.platform_backups (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete set null,
  backup_type text not null default 'full',
  status text not null default 'completed',
  label text,
  record_counts jsonb not null default '{}'::jsonb,
  snapshot jsonb, -- legacy only; new backups leave this NULL
  storage_path text,
  created_at timestamptz not null default now(),
  restored_at timestamptz,
  restored_by uuid references auth.users(id) on delete set null
);

alter table public.platform_backups add column if not exists storage_path text;
alter table public.platform_backups alter column snapshot drop not null;
create index if not exists platform_backups_created_at_idx on public.platform_backups(created_at desc);

alter table public.platform_backups enable row level security;
drop policy if exists platform_backups_super_admin_all on public.platform_backups;
create policy platform_backups_super_admin_all
on public.platform_backups
for all
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));

-- Private Storage bucket for actual backup files.
insert into storage.buckets (id, name, public)
values ('platform-backups', 'platform-backups', false)
on conflict (id) do update set public = false;

drop policy if exists platform_backups_storage_select on storage.objects;
drop policy if exists platform_backups_storage_insert on storage.objects;
drop policy if exists platform_backups_storage_update on storage.objects;
drop policy if exists platform_backups_storage_delete on storage.objects;

create policy platform_backups_storage_select
on storage.objects for select to authenticated
using (bucket_id = 'platform-backups' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));

create policy platform_backups_storage_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'platform-backups' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));

create policy platform_backups_storage_update
on storage.objects for update to authenticated
using (bucket_id = 'platform-backups' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'))
with check (bucket_id = 'platform-backups' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));

create policy platform_backups_storage_delete
on storage.objects for delete to authenticated
using (bucket_id = 'platform-backups' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));

-- Generates the full snapshot but DOES NOT store it in PostgreSQL. The web app
-- uploads the returned snapshot JSON to the private Storage bucket.
drop function if exists public.create_platform_backup(text);
create function public.create_platform_backup(p_label text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_snapshot jsonb;
  v_counts jsonb;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') then
    raise exception 'Super Admin access required';
  end if;

  v_snapshot := jsonb_build_object(
    'format', 'DARZZY_PLATFORM_BACKUP_V1',
    'created_at', now(),
    'label', coalesce(p_label, 'Manual backup'),
    'businesses', coalesce((select jsonb_agg(to_jsonb(x)) from public.businesses x), '[]'::jsonb),
    'customers', coalesce((select jsonb_agg(to_jsonb(x)) from public.customers x), '[]'::jsonb),
    'measurements', coalesce((select jsonb_agg(to_jsonb(x)) from public.measurements x), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(to_jsonb(x)) from public.orders x), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(to_jsonb(x)) from public.payments x), '[]'::jsonb),
    'appointments', coalesce((select jsonb_agg(to_jsonb(x)) from public.appointments x), '[]'::jsonb),
    'staff_members', coalesce((select jsonb_agg(to_jsonb(x)) from public.staff_members x), '[]'::jsonb),
    'order_staff_assignments', coalesce((select jsonb_agg(to_jsonb(x)) from public.order_staff_assignments x), '[]'::jsonb),
    'staff_payments', coalesce((select jsonb_agg(to_jsonb(x)) from public.staff_payments x), '[]'::jsonb),
    'tailor_fee_payments', coalesce((select jsonb_agg(to_jsonb(x)) from public.tailor_fee_payments x), '[]'::jsonb),
    'platform_settings', coalesce((select jsonb_agg(to_jsonb(x)) from public.platform_settings x), '[]'::jsonb),
    'notification_preferences', coalesce((select jsonb_agg(to_jsonb(x)) from public.notification_preferences x), '[]'::jsonb),
    'business_services', coalesce((select jsonb_agg(to_jsonb(x)) from public.business_services x), '[]'::jsonb)
  );

  v_counts := jsonb_build_object(
    'businesses', jsonb_array_length(v_snapshot->'businesses'),
    'customers', jsonb_array_length(v_snapshot->'customers'),
    'measurements', jsonb_array_length(v_snapshot->'measurements'),
    'orders', jsonb_array_length(v_snapshot->'orders'),
    'payments', jsonb_array_length(v_snapshot->'payments'),
    'appointments', jsonb_array_length(v_snapshot->'appointments'),
    'staff', jsonb_array_length(v_snapshot->'staff_members')
  );

  return jsonb_build_object('snapshot', v_snapshot, 'record_counts', v_counts);
end;
$$;

grant execute on function public.create_platform_backup(text) to authenticated;

create or replace function public.restore_platform_backup_from_snapshot(p_backup_id uuid, p_snapshot jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  b jsonb := p_snapshot;
  restored jsonb := '{}'::jsonb;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') then
    raise exception 'Super Admin access required';
  end if;

  if b is null then raise exception 'Backup snapshot is empty'; end if;
  if coalesce(b->>'format','') <> 'DARZZY_PLATFORM_BACKUP_V1' then raise exception 'Unsupported backup format'; end if;

  -- Parent records first.
  insert into public.businesses select * from jsonb_populate_recordset(null::public.businesses, b->'businesses') on conflict (id) do update set
    shop_name=excluded.shop_name, owner_name=excluded.owner_name, phone=excluded.phone, whatsapp=excluded.whatsapp,
    email=excluded.email, shop_address=excluded.shop_address, city=excluded.city, area=excluded.area,
    public_profile=excluded.public_profile, is_verified=excluded.is_verified, is_featured=excluded.is_featured,
    tagline=excluded.tagline, updated_at=excluded.updated_at;

  insert into public.customers select * from jsonb_populate_recordset(null::public.customers, b->'customers') on conflict (id) do update set
    business_id=excluded.business_id, name=excluded.name, mobile=excluded.mobile, email=excluded.email,
    gender=excluded.gender, address=excluded.address, city=excluded.city, tag=excluded.tag,
    notes=excluded.notes, order_count=excluded.order_count, last_visit_date=excluded.last_visit_date, updated_at=excluded.updated_at;

  insert into public.measurements select * from jsonb_populate_recordset(null::public.measurements, b->'measurements') on conflict (id) do update set
    business_id=excluded.business_id, customer_id=excluded.customer_id, garment_type=excluded.garment_type,
    unit=excluded.unit, values=excluded.values, notes=excluded.notes, updated_by=excluded.updated_by,
    is_active=excluded.is_active, updated_at=excluded.updated_at;

  insert into public.orders select * from jsonb_populate_recordset(null::public.orders, b->'orders') on conflict (id) do update set
    business_id=excluded.business_id, customer_id=excluded.customer_id, garment=excluded.garment,
    fabric=excluded.fabric, status=excluded.status, order_date=excluded.order_date, due_date=excluded.due_date,
    total_amount=excluded.total_amount, paid_amount=excluded.paid_amount, priority=excluded.priority,
    notes=excluded.notes, updated_at=excluded.updated_at;

  insert into public.payments select * from jsonb_populate_recordset(null::public.payments, b->'payments') on conflict (id) do update set
    business_id=excluded.business_id, order_id=excluded.order_id, customer_id=excluded.customer_id,
    payment_date=excluded.payment_date, amount=excluded.amount, method=excluded.method, status=excluded.status, note=excluded.note;

  insert into public.appointments select * from jsonb_populate_recordset(null::public.appointments, b->'appointments') on conflict (id) do update set
    business_id=excluded.business_id, customer_id=excluded.customer_id, title=excluded.title,
    appointment_at=excluded.appointment_at, notes=excluded.notes, status=excluded.status, updated_at=excluded.updated_at;

  insert into public.business_services select * from jsonb_populate_recordset(null::public.business_services, b->'business_services') on conflict (id) do update set
    business_id=excluded.business_id, name=excluded.name, active=excluded.active;

  insert into public.notification_preferences select * from jsonb_populate_recordset(null::public.notification_preferences, b->'notification_preferences') on conflict (business_id) do update set
    new_order=excluded.new_order, order_status_updates=excluded.order_status_updates, customer_messages=excluded.customer_messages,
    payment_notifications=excluded.payment_notifications, appointment_reminders=excluded.appointment_reminders, updated_at=excluded.updated_at;

  insert into public.staff_members select * from jsonb_populate_recordset(null::public.staff_members, b->'staff_members') on conflict (id) do update set
    business_id=excluded.business_id, name=excluded.name, phone=excluded.phone, role=excluded.role,
    skills=excluded.skills, joining_date=excluded.joining_date, pay_type=excluded.pay_type, pay_rate=excluded.pay_rate,
    active=excluded.active, notes=excluded.notes;

  insert into public.order_staff_assignments select * from jsonb_populate_recordset(null::public.order_staff_assignments, b->'order_staff_assignments') on conflict (id) do update set
    business_id=excluded.business_id, order_id=excluded.order_id, staff_id=excluded.staff_id, work_type=excluded.work_type,
    status=excluded.status, assigned_at=excluded.assigned_at, completed_at=excluded.completed_at,
    handover_from_staff_id=excluded.handover_from_staff_id, handover_note=excluded.handover_note;

  insert into public.staff_payments select * from jsonb_populate_recordset(null::public.staff_payments, b->'staff_payments') on conflict (id) do update set
    business_id=excluded.business_id, staff_id=excluded.staff_id, amount=excluded.amount, payment_date=excluded.payment_date,
    payment_type=excluded.payment_type, note=excluded.note;

  insert into public.tailor_fee_payments select * from jsonb_populate_recordset(null::public.tailor_fee_payments, b->'tailor_fee_payments') on conflict (id) do update set
    business_id=excluded.business_id, month_start=excluded.month_start, monthly_fee=excluded.monthly_fee,
    status=excluded.status, paid_at=excluded.paid_at, due_date=excluded.due_date;

  insert into public.platform_settings select * from jsonb_populate_recordset(null::public.platform_settings, b->'platform_settings') on conflict (key) do update set value=excluded.value, updated_at=excluded.updated_at;

  update public.platform_backups set restored_at=now(), restored_by=auth.uid() where id=p_backup_id;
  restored := jsonb_build_object('backup_id',p_backup_id,'restored_at',now(),'status','completed');
  return restored;
end;
$$;

-- Legacy restore helper: keeps old database-stored backups restorable until they are migrated.
drop function if exists public.restore_platform_backup(uuid);
create function public.restore_platform_backup(p_backup_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  b jsonb;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') then
    raise exception 'Super Admin access required';
  end if;
  select snapshot into b from public.platform_backups where id = p_backup_id;
  if b is null then raise exception 'This backup is stored in Supabase Storage. Use the current DARZZY app to restore it.'; end if;
  return public.restore_platform_backup_from_snapshot(p_backup_id, b);
end;
$$;

grant execute on function public.restore_platform_backup(uuid) to authenticated;
grant execute on function public.restore_platform_backup_from_snapshot(uuid, jsonb) to authenticated;

-- Keep only a bounded history by default. This removes metadata rows; the app should
-- delete the corresponding Storage objects before calling this function for old backups.
create or replace function public.cleanup_platform_backups(p_keep integer default 30)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare v_deleted integer;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') then
    raise exception 'Super Admin access required';
  end if;
  delete from public.platform_backups where id in (
    select id from public.platform_backups order by created_at desc offset greatest(p_keep,1)
  );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

grant execute on function public.cleanup_platform_backups(integer) to authenticated;
