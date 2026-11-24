# DARZZY Super Admin — Supabase Setup

This upgrade keeps the Super Admin console separate from the Tailor Dashboard and uses the existing DARZZY Supabase schema wherever possible.

## 1. Run the database migration

In Supabase SQL Editor, run:

`supabase_super_admin_upgrade.sql`

It adds only the platform-level structures that the existing schema does not contain:

- `tailor_fee_payments`
- `admin_notifications`
- `admin_permissions`
- `platform_settings`
- `profiles.force_password_change`
- `profiles.last_login_at`
- platform-admin permission helper functions and policies
- registration notification trigger
- `businesses.fee_plan`

It does **not** replace customer, measurement, order, or customer-payment tables.

## 2. Deploy the Edge Functions

These functions require Supabase's server-side `SUPABASE_SERVICE_ROLE_KEY`. The key is never included in frontend code.

Deploy/update:

- `approve-business-application`
- `admin-reset-user-password`
- `admin-manage-user`
- `submit-business-application`

With Supabase CLI from this project folder:

```bash
supabase functions deploy approve-business-application
supabase functions deploy admin-reset-user-password
supabase functions deploy admin-manage-user
supabase functions deploy submit-business-application
```

The functions validate the caller's authenticated platform-admin role before using the service role for Auth operations.

## 3. Existing environment variables

Keep the project's existing `.env` values. The browser only needs:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never put `SUPABASE_SERVICE_ROLE_KEY` in `.env` variables prefixed with `VITE_` or expose it to the browser.

## 4. Super Admin access

The existing `profiles.role = 'super_admin'` account remains the full platform administrator.

Staff administrators use `profiles.role = 'staff'` and their permissions are stored in `admin_permissions`.

## 5. What is live

The redesigned console reads from Supabase for:

- Tailors and applications
- Account status
- Registration dates
- Monthly fees and payment history
- Platform revenue
- Admin accounts and permissions
- Activity/audit logs
- Notifications
- Platform settings

Authentication actions such as create user, delete user, and password reset are performed server-side through Supabase Edge Functions.

## 6. Last-login tracking

On successful sign-in, DARZZY calls `record_last_login()` to update `profiles.last_login_at`. Existing accounts will show `—` until they next sign in.
