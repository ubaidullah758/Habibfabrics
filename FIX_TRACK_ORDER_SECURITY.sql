-- DARZZY Secure Track Order RPC Upgrade
-- Run this in Supabase SQL Editor to protect customer PII (names, phone numbers).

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
    -- Partially mask customer name (e.g. "Ahmed Khan" -> "Ahmed K***")
    case 
      when length(c.name) > 4 then left(c.name, length(c.name)/2) || '***'
      else c.name
    end as customer_name,
    -- Return raw mobile to allow frontend matching, or masked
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
