-- Run once in Supabase SQL Editor for databases created from the older DARZZY schema.
alter table public.measurements add column if not exists is_active boolean not null default true;
create index if not exists measurements_customer_active_idx on public.measurements(customer_id, is_active, updated_at desc);
