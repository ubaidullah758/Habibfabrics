-- DARZZY unified subscription + billing synchronization
-- Run ONCE after DARZZY_SUBSCRIPTION_ENFORCEMENT.sql.
-- This keeps the current subscription and the current billing period synchronized
-- when a Super Admin changes a tailor's plan or records payment details.

create or replace function public.admin_sync_subscription_billing_period(
  p_business_id uuid,
  p_plan_id text,
  p_billing_cycle text,
  p_list_price numeric,
  p_actual_paid numeric default null,
  p_discount_amount numeric default 0,
  p_status text default 'pending',
  p_payment_method text default null,
  p_payment_date timestamptz default null,
  p_payment_reference text default null,
  p_admin_note text default null
)
returns public.subscription_billing_periods
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period public.subscription_billing_periods;
  v_subscription_id uuid;
  v_period_start date;
  v_period_end date;
  v_due_date date;
begin
  if not public.is_super_admin() then
    raise exception 'Only Super Admin can synchronize subscription billing.';
  end if;

  select s.id
    into v_subscription_id
  from public.subscriptions s
  where s.business_id = p_business_id
  order by s.updated_at desc nulls last, s.created_at desc nulls last
  limit 1;

  if v_subscription_id is null then
    raise exception 'No subscription exists for this business.';
  end if;

  -- Prefer the current month, otherwise use the most recently updated billing period.
  select bp.*
    into v_period
  from public.subscription_billing_periods bp
  where bp.business_id = p_business_id
    and date_trunc('month', bp.period_start::date) = date_trunc('month', coalesce(p_payment_date, now())::date)
  order by bp.updated_at desc nulls last, bp.created_at desc nulls last
  limit 1;

  if v_period.id is null then
    select bp.*
      into v_period
    from public.subscription_billing_periods bp
    where bp.business_id = p_business_id
    order by bp.updated_at desc nulls last, bp.created_at desc nulls last
    limit 1;
  end if;

  if v_period.id is not null then
    update public.subscription_billing_periods
       set subscription_id = v_subscription_id,
           plan_id = p_plan_id,
           billing_cycle = p_billing_cycle,
           list_price = p_list_price,
           actual_paid = p_actual_paid,
           discount_amount = greatest(coalesce(p_discount_amount,0),0),
           status = p_status,
           paid_at = case when p_status = 'paid' then coalesce(p_payment_date, now()) else null end,
           payment_method = p_payment_method,
           payment_reference = p_payment_reference,
           admin_note = p_admin_note,
           updated_at = now()
     where id = v_period.id
     returning * into v_period;
  else
    v_period_start := date_trunc('month', coalesce(p_payment_date, now())::date)::date;
    v_period_end := (v_period_start + interval '1 month - 1 day')::date;
    v_due_date := (v_period_start + interval '9 days')::date;

    insert into public.subscription_billing_periods (
      subscription_id, business_id, plan_id, billing_cycle,
      period_start, period_end, due_date, list_price, actual_paid,
      discount_amount, status, paid_at, payment_method,
      payment_reference, admin_note
    ) values (
      v_subscription_id, p_business_id, p_plan_id, p_billing_cycle,
      v_period_start, v_period_end, v_due_date, p_list_price, p_actual_paid,
      greatest(coalesce(p_discount_amount,0),0), p_status,
      case when p_status = 'paid' then coalesce(p_payment_date, now()) else null end,
      p_payment_method, p_payment_reference, p_admin_note
    )
    returning * into v_period;
  end if;

  return v_period;
end;
$$;

revoke all on function public.admin_sync_subscription_billing_period(uuid,text,text,numeric,numeric,numeric,text,text,timestamptz,text,text) from public;
grant execute on function public.admin_sync_subscription_billing_period(uuid,text,text,numeric,numeric,numeric,text,text,timestamptz,text,text) to authenticated;
