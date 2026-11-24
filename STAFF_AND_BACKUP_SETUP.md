# DARZZY Staff & Backup Update

Run `supabase_staff_management.sql` in Supabase SQL Editor once before using Staff & Team.

This migration creates:
- `staff_members`
- `order_staff_assignments`
- `staff_payments`

The updated app then supports:
- Solo orders: `None — I will do it myself`
- Staff assignment at order creation
- Work type: Full Order, Cutting, Stitching, Finishing, Pressing, Embroidery, Alteration, Other
- Staff profiles with total/pending/completed work
- Work-by-type statistics
- Handover history from one staff member to another
- Monthly Salary / Per Suit / Per Piece / Custom rates
- Staff payment records
- Full JSON backup
- Upload & Restore from a DARZZY JSON backup

Important: run the SQL migration before adding staff or creating staff assignments. Existing customer/order/payment functionality is unchanged.

## Platform Backups & Recovery

Run `supabase_platform_recovery.sql` once in the Supabase SQL Editor. It adds the Super Admin application-level backup history and secure RPCs used by the **Backups & Recovery** section. The website/hero artwork is not changed by this migration.

After the SQL is applied, Super Admin can create a full snapshot and restore it by backup ID. Restore is additive/upsert by record ID and does not automatically delete newer unmatched records.
