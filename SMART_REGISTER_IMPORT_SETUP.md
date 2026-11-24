# DARZZY Smart Register Import

This version adds **Customers → Import Old Register**.

## Supabase Edge Function

The UI calls:

`smart-register-import`

It reads uploaded register images with Gemini and returns structured customer/measurement data for review. Nothing is written to the database until the tailor clicks **Confirm & Import**.

### 1. Add Gemini secret

In Supabase Dashboard:

**Project Settings → Edge Functions → Secrets**

Add:

`GEMINI_API_KEY = <your Gemini API key>`

Do not put this key in the Vite `.env` or browser code.

### 2. Deploy the function

From the project root, if Supabase CLI is installed and linked:

```bash
supabase functions deploy smart-register-import
```

If the project is not linked yet:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy smart-register-import
```

The function uses the authenticated Supabase session and Gemini 2.5 Flash.

## Import behavior

- Up to 30 register photos per batch.
- Photos are compressed to WebP and kept at or below 500 KB before processing.
- Existing customers are matched by mobile number.
- Missing measurements stay blank.
- Unknown/unmatched measurements are preserved in Notes as `Additional measurements from old register`.
- Unclear fields are marked for review.
- Customer identity is never fabricated when it is absent from the page.
- Data is shown in a review screen before database insertion.
