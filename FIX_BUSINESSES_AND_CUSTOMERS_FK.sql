-- ==============================================================================
-- DARZZY FIX: FIX BUSINESSES NOT-NULL CONSTRAINT, RLS & FOREIGN KEY
-- ==============================================================================
-- Paste and Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/njobsromywbjykahutya/sql

-- 1. Make owner_id nullable on businesses so PIN/Mobile authenticated tailors can link their business
ALTER TABLE public.businesses ALTER COLUMN owner_id DROP NOT NULL;

-- 2. Enable RLS and create full open access policy for businesses
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Businesses open access" ON public.businesses;
CREATE POLICY "Businesses open access" ON public.businesses FOR ALL USING (true) WITH CHECK (true);

-- 3. Populate missing businesses from business_applications
INSERT INTO public.businesses (id, phone, email, shop_name, owner_name, account_status)
SELECT 
    id, 
    phone, 
    COALESCE(email, phone || '@darzzy.app'), 
    COALESCE(shop_name, 'Darzzy Studio'), 
    COALESCE(owner_name, 'Master Tailor'), 
    'active'
FROM public.business_applications
WHERE id NOT IN (SELECT id FROM public.businesses)
  AND phone != '0000000000'
ON CONFLICT (id) DO NOTHING;

-- Ensure exact application ID for 03324875992 exists in businesses
INSERT INTO public.businesses (id, phone, email, shop_name, owner_name, account_status)
VALUES (
    '67a53bdc-8c26-4087-9357-5fa1126f6848',
    '03324875992',
    '03324875992@darzzy.app',
    'Darzzy Studio',
    'Master Tailor',
    'active'
)
ON CONFLICT (id) DO UPDATE SET
    phone = EXCLUDED.phone,
    email = EXCLUDED.email,
    shop_name = EXCLUDED.shop_name,
    owner_name = EXCLUDED.owner_name,
    account_status = 'active';

-- 4. Enable open RLS for customers, orders, measurements, payments
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers open access" ON public.customers;
CREATE POLICY "Customers open access" ON public.customers FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Orders open access" ON public.orders;
CREATE POLICY "Orders open access" ON public.orders FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.measurements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Measurements open access" ON public.measurements;
CREATE POLICY "Measurements open access" ON public.measurements FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Payments open access" ON public.payments;
CREATE POLICY "Payments open access" ON public.payments FOR ALL USING (true) WITH CHECK (true);
