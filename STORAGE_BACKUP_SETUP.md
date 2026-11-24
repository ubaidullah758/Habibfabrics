# DARZZY Storage-backed Super Admin Backups

This update moves application backup snapshots out of PostgreSQL JSONB storage and into a private Supabase Storage bucket named `platform-backups`.

## What changes
- Super Admin backup generation still captures the same DARZZY application data.
- Actual backup JSON is stored as a private Storage object.
- `public.platform_backups` keeps metadata and `storage_path`; new rows leave `snapshot` NULL.
- Existing legacy rows that still contain `snapshot` are automatically migrated to Storage the first time the Super Admin opens **Backups & Recovery**.
- Restore downloads the private Storage JSON and sends the snapshot to a secure Super Admin-only restore RPC.
- Existing Super Admin recovery UI and the rest of the website are unchanged.

## Supabase step
Run `supabase_platform_recovery.sql` once in the Supabase SQL Editor. It creates the private bucket, Storage RLS policies, the `storage_path` column, and the updated backup/restore RPCs.

After the SQL finishes, deploy the updated website.

## Existing backup
The current database-stored backup is not deleted blindly. On the updated Recovery page it is uploaded to Storage first; only after a successful upload is its database `snapshot` cleared and `storage_path` saved.


## Business images
Run `supabase_business_assets_storage.sql` once. Tailor profile photos, business logos and cover images are uploaded to the public `business-assets` Storage bucket. The database keeps only their public URLs. New uploads overwrite the same per-business object, so old image versions do not accumulate. Existing legacy data-URL images are migrated automatically when the business session is restored or the profile is saved.


## Signup logos
New signup logos are uploaded by the server-side application function directly to `business-assets` instead of being stored as large base64 text in `business_applications`. Legacy requests are supported during approval and their old `logo_data_url` is cleared after approval.
