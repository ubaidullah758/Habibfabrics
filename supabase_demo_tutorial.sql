-- DARZZY Demo Tutorial public read setting
-- Run this once in Supabase SQL Editor after the platform_settings table exists.

insert into public.platform_settings(key, value)
values ('demo_tutorial_url', '')
on conflict (key) do nothing;

drop policy if exists platform_public_demo_tutorial_read on public.platform_settings;
create policy platform_public_demo_tutorial_read
on public.platform_settings
for select
to anon, authenticated
using (key in ('demo_tutorial_url', 'social_facebook', 'social_instagram', 'social_youtube', 'social_linkedin'));
