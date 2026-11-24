-- DARZZY Staff Management + Order Assignment + Staff Payments
create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  role text not null default 'Tailor',
  skills jsonb not null default '[]'::jsonb,
  joining_date date not null default current_date,
  pay_type text not null default 'Monthly Salary',
  pay_rate numeric(12,2) not null default 0,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists staff_members_business_idx on public.staff_members(business_id);

create table if not exists public.order_staff_assignments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  staff_id uuid not null references public.staff_members(id) on delete restrict,
  work_type text not null default 'Full Order',
  status text not null default 'Pending',
  assigned_at timestamptz not null default now(),
  completed_at timestamptz,
  handover_from_staff_id uuid references public.staff_members(id) on delete set null,
  handover_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists order_staff_assignments_business_idx on public.order_staff_assignments(business_id);
create index if not exists order_staff_assignments_order_idx on public.order_staff_assignments(order_id);
create index if not exists order_staff_assignments_staff_idx on public.order_staff_assignments(staff_id);

create table if not exists public.staff_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  staff_id uuid not null references public.staff_members(id) on delete cascade,
  amount numeric(12,2) not null default 0,
  payment_date timestamptz not null default now(),
  payment_type text not null default 'Salary',
  note text,
  created_at timestamptz not null default now()
);
create index if not exists staff_payments_business_idx on public.staff_payments(business_id);
create index if not exists staff_payments_staff_idx on public.staff_payments(staff_id);

alter table public.staff_members enable row level security;
alter table public.order_staff_assignments enable row level security;
alter table public.staff_payments enable row level security;

drop policy if exists staff_members_business_access on public.staff_members;
create policy staff_members_business_access on public.staff_members
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

drop policy if exists order_staff_assignments_business_access on public.order_staff_assignments;
create policy order_staff_assignments_business_access on public.order_staff_assignments
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

drop policy if exists staff_payments_business_access on public.staff_payments;
create policy staff_payments_business_access on public.staff_payments
for all using (business_id = public.current_business_id() or public.is_super_admin())
with check (business_id = public.current_business_id() or public.is_super_admin());

-- Keep updated_at current for staff records.
drop trigger if exists staff_members_set_updated_at on public.staff_members;
create trigger staff_members_set_updated_at before update on public.staff_members
for each row execute procedure public.set_updated_at();

drop trigger if exists order_staff_assignments_set_updated_at on public.order_staff_assignments;
create trigger order_staff_assignments_set_updated_at before update on public.order_staff_assignments
for each row execute procedure public.set_updated_at();
