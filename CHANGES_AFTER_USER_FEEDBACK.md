# DARZZY fixes after user feedback

- Measurement page header is now only `Measurement Book` with one customer search bar; the duplicate selector/extra heading was removed.
- Measurement search now drives the active customer to the first matching result.
- Customer Directory now has a delete action with confirmation. Deletion removes dependent payments/orders first because the existing schema uses RESTRICT for customer references.
- Payment modal now shows Total Amount, Paid Amount and Remaining Balance before recording a payment.
- Customer Profile now shows live calculated Orders, Total Amount, Total Paid and Remaining Balance from the loaded order/payment records.
- Print Measurement Slip retains the close/back control so the user can return after printing.
- Account Settings now has a working owner-name field and secure old-password verification followed by Supabase Auth password update.
- Digital Shop remains separate and saves through the existing Supabase business profile flow, including logo, cover, WhatsApp and directory publishing.
- Staff & Team has a working add/activate/deactivate/delete roster UI and staff backup is included in the full JSON backup.
- Data & Backup exports the current loaded customers, orders and payments rather than mock/static data.
