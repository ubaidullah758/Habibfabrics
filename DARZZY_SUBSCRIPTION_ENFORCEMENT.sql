-- DARZZY subscription enforcement
-- Run AFTER the existing subscription schema/functions are installed.
-- This migration makes plan limits enforceable at the database boundary.
--
-- Expected existing RPC:
--   public.darzzy_subscription_entitlement(p_business_id uuid)
-- returning:
--   plan_id, customer_limit, monthly_order_limit,
--   can_track_order, can_manage_staff, ...

create or replace function public.darzzy_enforce_customer_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer;
  v_count integer;
begin
  select customer_limit
    into v_limit
    from public.darzzy_subscription_entitlement(new.business_id)
    limit 1;

  if v_limit is null then
    return new;
  end if;

  select count(*)::integer
    into v_count
    from public.customers
   where business_id = new.business_id;

  if v_count >= v_limit then
    raise exception using
      errcode = 'P0001',
      message = format(
        'Customer limit reached. Your current plan allows up to %s customers. Upgrade your subscription to add more.',
        v_limit
      );
  end if;

  return new;
end;
$$;

drop trigger if exists customers_subscription_limit on public.customers;
create trigger customers_subscription_limit
before insert on public.customers
for each row
execute function public.darzzy_enforce_customer_limit();


create or replace function public.darzzy_enforce_monthly_order_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer;
  v_count integer;
begin
  select monthly_order_limit
    into v_limit
    from public.darzzy_subscription_entitlement(new.business_id)
    limit 1;

  if v_limit is null then
    return new;
  end if;

  select count(*)::integer
    into v_count
    from public.orders
   where business_id = new.business_id
     and order_date >= date_trunc('month', now())
     and order_date < date_trunc('month', now()) + interval '1 month';

  if v_count >= v_limit then
    raise exception using
      errcode = 'P0001',
      message = format(
        'Monthly order limit reached. Your current plan allows %s orders per month. Upgrade your subscription to continue.',
        v_limit
      );
  end if;

  return new;
end;
$$;

drop trigger if exists orders_subscription_limit on public.orders;
create trigger orders_subscription_limit
before insert on public.orders
for each row
execute function public.darzzy_enforce_monthly_order_limit();


create or replace function public.darzzy_enforce_staff_feature()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_allowed boolean;
begin
  select coalesce(can_manage_staff, false)
    into v_allowed
    from public.darzzy_subscription_entitlement(new.business_id)
    limit 1;

  if not v_allowed then
    raise exception using
      errcode = 'P0001',
      message = 'Staff & Team Management is a Business feature. Upgrade your subscription to add staff.';
  end if;

  return new;
end;
$$;

drop trigger if exists staff_subscription_feature on public.staff_members;
create trigger staff_subscription_feature
before insert on public.staff_members
for each row
execute function public.darzzy_enforce_staff_feature();


-- Subscription-aware public tracking RPC.
-- This keeps the same customer-facing fields as the existing public tracking
-- flow, but checks the tailor subscription before returning an order.
create or replace function public.track_public_order_by_subscription(
  p_business_id uuid,
  p_order_number integer
)
returns table(
  order_number integer,
  customer_name text,
  mobile text,
  garment text,
  fabric text,
  status text,
  order_date timestamptz,
  due_date timestamptz,
  total_amount numeric,
  paid_amount numeric,
  priority text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_allowed boolean;
  v_plan text;
begin
  -- Track Order is explicitly a Professional + Business feature.
  -- Check the actual plan ID rather than trusting a stale can_track_order flag.
  select lower(coalesce(plan_id, 'starter'))
    into v_plan
    from public.darzzy_subscription_entitlement(p_business_id)
    limit 1;

  v_allowed := v_plan in ('professional', 'business');

  if not v_allowed then
    raise exception using
      errcode = 'P0001',
      message = 'Track Order is a Professional feature. This tailor''s current plan does not include customer order tracking.';
  end if;

  return query
  select
    o.order_number,
    c.name,
    c.mobile,
    o.garment,
    coalesce(o.fabric, ''),
    o.status::text,
    o.order_date,
    o.due_date,
    o.total_amount,
    o.paid_amount,
    coalesce(o.priority, 'Normal')
  from public.orders o
  join public.customers c on c.id = o.customer_id
  where o.business_id = p_business_id
    and o.order_number = p_order_number
  limit 1;
end;
$$;

revoke all on function public.track_public_order_by_subscription(uuid, integer) from public;
grant execute on function public.track_public_order_by_subscription(uuid, integer) to anon, authenticated;

create index if not exists customers_business_created_idx
  on public.customers(business_id, created_at);

create index if not exists orders_business_order_date_idx
  on public.orders(business_id, order_date);
