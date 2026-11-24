# DARZZY Contact Inquiries

The public Contact form no longer sends its form submission to WhatsApp.

Flow:

`Contact Page → Supabase contact_inquiries → Super Admin → Inquiries`

## One-time Supabase setup

Open the Supabase Dashboard → SQL Editor and run:

`supabase_contact_inquiries.sql`

After that:

1. Start DARZZY with `npm run dev`.
2. Open the Contact page.
3. Fill the form and click **Submit Request**.
4. Sign in as Super Admin.
5. Open **Inquiries** in the Super Admin sidebar.
6. The submitted request should appear there as **New**.

The Super Admin can change the status to **Contacted** or **Closed**, or delete an inquiry.

The WhatsApp helpline card on the left remains unchanged. Only the Contact form's submission button/form flow was changed.
