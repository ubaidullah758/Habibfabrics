# DARZZY Step 3D — Corrected UI + Payments

This version is based on the working Step 3D source and preserves the Supabase schema.

## Use
1. Copy the `.env` from your currently working DARZZY project into this folder.
2. Run `npm install`.
3. Run `npm run dev`.
4. Login using the same active Business Owner account that successfully created Customers and Orders.

## Included fixes
- Smaller public-page headings (About, Contact, Features, How It Works, Find Tailors).
- Professional About page wording.
- Find Tailors comparison points in Features.
- More restrained WhatsApp styling.
- No hard-coded dashboard contact number.
- Customer/order/payment dashboard counts remain data-driven.
- Login keeps the actual Supabase authentication flow and no demo credentials.
- Legacy accounts with a valid active business are not rejected merely because the profile row is missing.
- Payment modal now correctly receives `initialOrderId`.
