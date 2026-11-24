# DARZZY Staff Login + Staff Portal

This update adds:
- Staff member Supabase Auth login created from Tailor Master > Settings > Staff & Team.
- Separate Staff Portal after staff login.
- Staff sees only assigned orders/work.
- Staff can Start Work / Mark Done.
- Master Tailor sees staff completion and can Confirm Order Complete.
- Existing Staff & Team assignment and payment history remains connected.
- Staff salary/work-payment summary remains visible to Master Tailor.
- Indian Rupee icon was removed; payments use generic banknote icon and Rs. text.
- Global button press/focus feedback was added.
- Quick Order and print-slip modals are responsive on laptop/desktop and mobile.

## Supabase database

After the existing Staff & Team tables are present, run:

`DARZZY_STAFF_LOGIN_SETUP.sql`

Do not run the file more than once unless needed; it uses `IF NOT EXISTS` and replaces policies safely.

## Edge Function

The existing `admin-manage-user` Edge Function was extended with an `action: create_staff` operation. It creates the Auth user server-side, updates the profile role to `staff`, and creates the linked `staff_members` row.

Deploy the updated function from the project root with Supabase CLI:

`supabase functions deploy admin-manage-user`

The function requires the normal Supabase Edge Function secrets, especially `SUPABASE_SERVICE_ROLE_KEY`. Never put the service-role key in the Vite `.env` or frontend source.

## Staff flow

1. Master Tailor opens Settings > Staff & Team.
2. Click Add Staff.
3. Enter staff details plus Login Email and Initial Password.
4. Save Staff.
5. Staff signs in through the normal DARZZY login page.
6. Staff is routed to Staff Portal, not the Master Tailor dashboard.
7. Staff sees only assigned work.
8. Staff clicks Mark Done.
9. Master Tailor sees `Done — Confirm Order Complete` on the staff profile.
10. Master Tailor confirms the order, changing the order status to Completed.
