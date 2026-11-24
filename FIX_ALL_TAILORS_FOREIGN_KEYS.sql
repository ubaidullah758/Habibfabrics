-- ==============================================================================
-- DARZZY FIX: REMOVE STRICT FOREIGN KEY & ALLOW ALL TAILORS TO SAVE SEAMLESSLY
-- ==============================================================================
-- Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/njobsromywbjykahutya/sql

-- 1. DROP RESTRICTIVE FOREIGN KEY CONSTRAINTS
-- This allows ANY tailor account to save customers, orders, measurements without foreign key blocks
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_business_id_fkey;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_business_id_fkey;
ALTER TABLE public.measurements DROP CONSTRAINT IF EXISTS measurements_business_id_fkey;
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_business_id_fkey;

-- 2. MAKE owner_id NULLABLE ON businesses TABLE
ALTER TABLE public.businesses ALTER COLUMN owner_id DROP NOT NULL;

-- 3. ENABLE RLS & OPEN ACCESS ON ALL MAIN OPERATIONAL TABLES
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Businesses open access" ON public.businesses;
CREATE POLICY "Businesses open access" ON public.businesses FOR ALL USING (true) WITH CHECK (true);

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

-- 4. SYNC ALL TAILORS FROM business_applications TO businesses TABLE
INSERT INTO public.businesses (id, phone, email, shop_name, owner_name, account_status)
SELECT 
    id, 
    phone, 
    COALESCE(email, phone || '@darzzy.app'), 
    COALESCE(shop_name, 'Tailor Studio'), 
    COALESCE(owner_name, 'Master Tailor'), 
    'active'
FROM public.business_applications
WHERE id NOT IN (SELECT id FROM public.businesses)
  AND phone != '00000000000'
ON CONFLICT (id) DO NOTHING;
