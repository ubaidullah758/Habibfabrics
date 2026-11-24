-- DARZZY public Contact page inquiries
-- Run this in Supabase SQL Editor before testing the Contact form.

create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  mobile text not null,
  shop_name text not null default '',
  city text not null default '',
  message text,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_inquiries_status_idx
on public.contact_inquiries(status);

create index if not exists contact_inquiries_created_at_idx
on public.contact_inquiries(created_at desc);

alter table public.contact_inquiries enable row level security;

-- Public Contact form can submit a new inquiry only.
drop policy if exists public_submit_contact_inquiry on public.contact_inquiries;
create policy public_submit_contact_inquiry
on public.contact_inquiries
for insert
to anon, authenticated
with check (
  status = 'new'
);

-- Only Super Admins can read, update, and delete inquiries.
drop policy if exists admin_manage_contact_inquiries on public.contact_inquiries;
create policy admin_manage_contact_inquiries
on public.contact_inquiries
for all
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- Keep updated_at current when an admin changes status.
drop trigger if exists contact_inquiries_set_updated_at on public.contact_inquiries;
create trigger contact_inquiries_set_updated_at
before update on public.contact_inquiries
for each row execute procedure public.set_updated_at();
