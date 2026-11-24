-- DARZZY: Public customer reviews for Find Tailors
-- Run once in Supabase SQL Editor.

create table if not exists public.business_reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) between 5 and 500),
  is_approved boolean not null default true,
  is_verified_customer boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists business_reviews_business_idx
  on public.business_reviews(business_id, is_approved, created_at desc);

alter table public.business_reviews enable row level security;

drop policy if exists public_read_approved_business_reviews on public.business_reviews;
create policy public_read_approved_business_reviews
  on public.business_reviews
  for select
  using (
    is_approved = true
    and exists (
      select 1 from public.businesses b
      where b.id = business_reviews.business_id
        and b.public_profile = true
        and b.account_status = 'active'::public.account_status
    )
  );

drop policy if exists public_submit_business_reviews on public.business_reviews;
create policy public_submit_business_reviews
  on public.business_reviews
  for insert
  to anon, authenticated
  with check (
    is_approved = true
    and is_sample = false
    and is_verified_customer = false
    and exists (
      select 1 from public.businesses b
      where b.id = business_reviews.business_id
        and b.public_profile = true
        and b.account_status = 'active'::public.account_status
    )
  );

-- Keep the aggregate rating/count on businesses synchronized with real customer reviews.
create or replace function public.refresh_business_review_stats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.businesses b
  set
    rating = coalesce((
      select round(avg(r.rating)::numeric, 2)
      from public.business_reviews r
      where r.business_id = coalesce(new.business_id, old.business_id)
        and r.is_approved = true
        and r.is_sample = false
    ), 0),
    review_count = (
      select count(*)
      from public.business_reviews r
      where r.business_id = coalesce(new.business_id, old.business_id)
        and r.is_approved = true
        and r.is_sample = false
    ),
    updated_at = now()
  where b.id = coalesce(new.business_id, old.business_id);

  if tg_op = 'UPDATE' and old.business_id is distinct from new.business_id then
    update public.businesses b
    set
      rating = coalesce((
        select round(avg(r.rating)::numeric, 2)
        from public.business_reviews r
        where r.business_id = old.business_id
          and r.is_approved = true
          and r.is_sample = false
      ), 0),
      review_count = (
        select count(*) from public.business_reviews r
        where r.business_id = old.business_id
          and r.is_approved = true
          and r.is_sample = false
      ),
      updated_at = now()
    where b.id = old.business_id;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists business_reviews_refresh_stats on public.business_reviews;
create trigger business_reviews_refresh_stats
after insert or update or delete on public.business_reviews
for each row execute function public.refresh_business_review_stats();

-- Recalculate existing businesses once after installing the migration.
update public.businesses b
set
  rating = coalesce((
    select round(avg(r.rating)::numeric, 2)
    from public.business_reviews r
    where r.business_id = b.id and r.is_approved = true and r.is_sample = false
  ), 0),
  review_count = (
    select count(*) from public.business_reviews r
    where r.business_id = b.id and r.is_approved = true and r.is_sample = false
  );
