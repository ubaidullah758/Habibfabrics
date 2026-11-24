# DARZZY Login Fix Notes

- Added a root-level React error boundary so dashboard/runtime errors after authentication no longer produce a blank white screen.
- Login now explicitly rejects an authenticated Supabase user when no `profiles` row exists, instead of silently falling back to `business_owner`.
- Existing role routing remains `super_admin`, `business_owner`, and `staff`.
- The locked hero component and its laptop/mobile/tagline/ribbon artwork were not modified.

If login still fails with an inline error, the exact Supabase error message should now be visible instead of a white screen.
