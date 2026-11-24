-- DARZZY Staff Login + Secure Staff Portal
-- Run this AFTER the Staff & Team tables have been created.
-- Existing customers/orders/payments are not deleted.

alter table public.staff_members
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null,
  add column if not exists login_email text;

create unique index if not exists staff_members_auth_user_id_uidx
  on public.staff_members(auth_user_id)
  where auth_user_id is not null;

create unique index if not exists staff_members_business_login_email_uidx
  on public.staff_members(business_id, lower(login_email))
  where login_email is not null;

-- Make current_business_id work for both the workshop owner and a logged-in staff member.
create or replace function public.current_business_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select id from public.businesses where owner_id = auth.uid() and account_status = 'active' limit 1),
    (select business_id from public.staff_members where auth_user_id = auth.uid() and active = true limit 1)
  );
$$;

-- Business owner may read the business record; a linked staff member may only read
-- the workshop they belong to (needed for the staff portal header/branding).
drop policy if exists businesses_staff_access on public.businesses;
create policy businesses_staff_access on public.businesses
for select using (
  owner_id = auth.uid()
  or public.is_super_admin()
  or id = public.current_business_id()
);

-- Replace broad staff-table policies with owner/admin full access and staff self-access.
drop policy if exists staff_members_business_access on public.staff_members;
create policy staff_members_business_access on public.staff_members
for all using (
  public.is_super_admin()
  or business_id = public.current_business_id() and exists (
    select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()
  )
  or auth_user_id = auth.uid()
)
with check (
  public.is_super_admin()
  or business_id = public.current_business_id() and exists (
    select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()
  )
);

-- Staff can only see their own assignments; the workshop owner/admin can manage all.
drop policy if exists order_staff_assignments_business_access on public.order_staff_assignments;
create policy order_staff_assignments_business_access on public.order_staff_assignments
for all using (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
  or (business_id = public.current_business_id() and staff_id in (select id from public.staff_members where auth_user_id = auth.uid() and active = true))
)
with check (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
  or (business_id = public.current_business_id() and staff_id in (select id from public.staff_members where auth_user_id = auth.uid() and active = true))
);

-- Staff can read only orders assigned to them. They cannot edit/delete orders.
drop policy if exists orders_staff_select on public.orders;
create policy orders_staff_select on public.orders
for select using (
  business_id = public.current_business_id()
  and exists (
    select 1 from public.order_staff_assignments a
    join public.staff_members s on s.id = a.staff_id
    where a.order_id = orders.id
      and s.auth_user_id = auth.uid()
      and s.active = true
  )
);

-- Staff needs the customer name/mobile shown on their assigned order card.
drop policy if exists customers_staff_select on public.customers;
create policy customers_staff_select on public.customers
for select using (
  business_id = public.current_business_id()
  and exists (
    select 1
    from public.orders o
    join public.order_staff_assignments a on a.order_id = o.id
    join public.staff_members s on s.id = a.staff_id
    where o.customer_id = customers.id
      and s.auth_user_id = auth.uid()
      and s.active = true
  )
);

-- Staff payments are private to the staff member; owner/admin can manage all.
drop policy if exists staff_payments_business_access on public.staff_payments;
create policy staff_payments_business_access on public.staff_payments
for all using (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
  or (business_id = public.current_business_id() and staff_id in (select id from public.staff_members where auth_user_id = auth.uid() and active = true))
)
with check (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
  or (business_id = public.current_business_id() and staff_id in (select id from public.staff_members where auth_user_id = auth.uid() and active = true))
);

-- Optional helper for quick verification.
select id, name, login_email, auth_user_id, active
from public.staff_members
order by created_at desc;

-- Tighten the original business-wide policies so a staff session does NOT inherit
-- access to every customer/order/payment just because current_business_id() resolves.
drop policy if exists customers_business_access on public.customers;
create policy customers_business_access on public.customers
for all using (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
)
with check (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
);

drop policy if exists measurements_business_access on public.measurements;
create policy measurements_business_access on public.measurements
for all using (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
)
with check (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
);

drop policy if exists orders_business_access on public.orders;
create policy orders_business_access on public.orders
for all using (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
)
with check (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
);

drop policy if exists payments_business_access on public.payments;
create policy payments_business_access on public.payments
for all using (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
)
with check (
  public.is_super_admin()
  or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
);
