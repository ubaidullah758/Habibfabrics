# DARZZY — Step 2: Supabase Authentication

This version replaces the demo/localStorage login with Supabase Auth.

## 1. Install dependency

Run in the project folder:

```bash
npm install
```

This installs `@supabase/supabase-js` from package.json.

## 2. Configure environment variables

Create a `.env` file in the project root and add:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Get both values from Supabase Dashboard → Project Settings → API.

Use only the publishable/anon key in the browser. NEVER put the service-role key in the React/Vite frontend.

## 3. Supabase Auth

The app now uses:
- signInWithPassword for login
- signUp for registration
- resetPasswordForEmail for Forgot Password
- persistent Supabase sessions
- account-status checks from `profiles` / `businesses`

Blocked or suspended accounts are signed out and denied access.

## 4. Email confirmation

If Supabase requires email confirmation, signup will show a message asking the user to confirm their email. After confirmation, they can log in.

For a production app, keep email confirmation enabled.

## 5. Important

The current project still contains local demo data for Customers, Orders and Payments. Step 2 only replaces authentication and connects the business profile to Supabase.

The next step is migrating Customers, Measurements, Orders and Payments from localStorage to Supabase using the tables created in Step 1.


## Account Request Workflow (Step 2 update)
Public signup now creates a `business_applications` request only. It does NOT create a Supabase Auth user or a business account. A Super Admin must review/approve the request and then create the customer's real Auth account.

Run `supabase_signup_requests.sql` once in Supabase SQL Editor.
