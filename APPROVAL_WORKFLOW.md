# DARZZY Account Approval Workflow

1. Public signup calls `submit-business-application`.
2. The Edge Function encrypts the applicant password using AES-GCM and the server-side service key, then stores only ciphertext + IV in `business_applications`.
3. The request remains `pending`; no Auth user exists yet.
4. Super Admin opens Account Requests and clicks Approve.
5. `approve-business-application` verifies the caller is a Super Admin, decrypts the password server-side, creates the Supabase Auth user, updates the profile, creates the business, marks the application approved, logs the action, and deletes the encrypted credential from the application.
6. Customer can now sign in using the password they chose at signup.

## Deploy Edge Functions

From the project root with Supabase CLI linked to this project:

```bash
supabase functions deploy submit-business-application
supabase functions deploy approve-business-application
supabase functions deploy admin-reset-user-password
```

The Supabase Edge Functions environment already provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Never put the service-role key in `.env` for the browser app.
