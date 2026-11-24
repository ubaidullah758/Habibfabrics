-- DARZZY public social media links read policy
-- Run this once in Supabase SQL Editor if the existing public demo-tutorial policy
-- was already created. This allows the public footer to read only the social links
-- saved by Super Admin; other platform settings remain protected.

drop policy if exists platform_public_demo_tutorial_read on public.platform_settings;

create policy platform_public_demo_tutorial_read
on public.platform_settings
for select
to anon, authenticated
using (key in ('demo_tutorial_url', 'social_facebook', 'social_instagram', 'social_youtube', 'social_linkedin'));
