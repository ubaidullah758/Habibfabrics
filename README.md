<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/053dd99b-5e7f-43ca-861d-6aa7c1caa3ba

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## Local setup note

This ZIP intentionally does not include the private `.env` file. Copy your existing `.env` from the previous DARZZY project into this project root (next to `package.json`) and keep the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` values there. Never put a Supabase service-role key in the frontend.

## DARZZY Step 3B — Measurements → Supabase

Measurements are now persisted in `public.measurements` rather than only in client state.
- Active measurements use `is_active = true`.
- Re-saving a garment archives the previous active version as history.
- Deleting a measurement archives it instead of destroying history.
- Customer loading retrieves both active measurements and history from Supabase.
- Run `supabase_step_3b_measurements.sql` once in the Supabase SQL Editor.
