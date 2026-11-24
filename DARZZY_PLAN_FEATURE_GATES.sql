-- DARZZY plan feature gates for public directory + customer order tracking
-- Run once in Supabase SQL Editor.

create or replace function public.darzzy_public_trackable_businesses()
returns table(business_id uuid, plan_id text)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with resolved_plans as (
    select
      b.id as b_id,
      coalesce(
        (select lower(ts.plan_id) from public.tailor_subscriptions ts where ts.business_id = b.id and ts.status = 'active' order by ts.created_at desc limit 1),
        (select lower(s.plan_id) from public.subscriptions s where s.business_id = b.id and s.status in ('active','trialing') order by s.updated_at desc nulls last, s.created_at desc nulls last limit 1),
        lower(b.subscription_plan),
        'starter'
      ) as p_id
    from public.businesses b
    where b.account_status = 'active'
  )
  select
    rp.b_id as business_id,
    rp.p_id as plan_id
  from resolved_plans rp
  where rp.p_id in ('professional', 'business');
end;
$$;

revoke all on function public.darzzy_public_trackable_businesses() from public;
grant execute on function public.darzzy_public_trackable_businesses() to anon, authenticated;
