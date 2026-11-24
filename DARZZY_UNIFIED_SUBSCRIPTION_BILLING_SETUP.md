# DARZZY Unified Subscription & Billing

Run `DARZZY_UNIFIED_SUBSCRIPTION_BILLING.sql` once in the DARZZY Supabase SQL Editor, after the existing subscription/enforcement SQL has already been applied.

This migration adds `admin_sync_subscription_billing_period`, which keeps the current subscription and current billing period synchronized when a Super Admin changes a tailor's plan or payment details.

The Super Admin UI now uses one **Manage Subscription & Payment** flow for a tailor. The Tailor Management list also reads the current subscription as the primary plan source, rather than displaying an old billing-period plan.
