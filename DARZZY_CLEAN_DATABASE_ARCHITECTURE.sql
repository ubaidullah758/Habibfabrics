-- ==============================================================================
-- DARZZY TAILORING SYSTEM - SINGLE SOURCE OF TRUTH DATABASE SCHEMA & CLEANUP
-- ==============================================================================
-- Run this script in Supabase SQL Editor: https://supabase.com/dashboard/project/njobsromywbjykahutya/sql
-- This fixes:
-- 1. Drops old broken trigger trying to reference non-existent 'tailor_subscriptions' table
-- 2. Ensures customers, orders, measurements, payments use clean UUIDs and proper foreign keys
-- 3. Enables clean RLS policies so Laptop & Mobile seamlessly read/write
-- ==============================================================================

-- 1. DROP BROKEN TRIGGERS ON CUSTOMERS & ORDERS
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT trigger_name, event_object_table 
        FROM information_schema.triggers 
        WHERE event_object_table IN ('customers', 'orders', 'measurements', 'payments', 'customer_measurements')
          AND trigger_schema = 'public'
    ) LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(r.trigger_name) || ' ON ' || quote_ident(r.event_object_table) || ' CASCADE;';
    END LOOP;
END $$;

-- 2. CREATE A COMPATIBILITY VIEW / TABLE FOR tailor_subscriptions (if any trigger or function still references it)
CREATE TABLE IF NOT EXISTS public.tailor_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    plan_id TEXT DEFAULT 'starter',
    status TEXT DEFAULT 'active',
    customer_limit INT DEFAULT 500,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. ENSURE MAIN TABLES EXIST WITH CLEAN UUID PRIMARY KEYS

-- CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    customer_number INT,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    email TEXT,
    gender TEXT DEFAULT 'Male',
    address TEXT,
    city TEXT,
    tag TEXT DEFAULT 'Regular',
    notes JSONB DEFAULT '[]'::jsonb,
    family_members JSONB DEFAULT '[]'::jsonb,
    order_count INT DEFAULT 0,
    last_visit_date TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- MEASUREMENTS TABLE
CREATE TABLE IF NOT EXISTS public.measurements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    garment_type TEXT NOT NULL,
    profile_name TEXT DEFAULT 'Self',
    person_relation TEXT,
    person_name TEXT,
    unit TEXT DEFAULT 'Inches',
    values JSONB DEFAULT '{}'::jsonb,
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    updated_by TEXT DEFAULT 'Master Tailor',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    order_number INT,
    garment TEXT NOT NULL,
    fabric TEXT,
    status TEXT DEFAULT 'Pending',
    order_date TIMESTAMPTZ DEFAULT now(),
    due_date TIMESTAMPTZ,
    total_amount NUMERIC DEFAULT 0,
    paid_amount NUMERIC DEFAULT 0,
    priority TEXT DEFAULT 'Normal',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    payment_number INT,
    payment_date TIMESTAMPTZ DEFAULT now(),
    amount NUMERIC NOT NULL DEFAULT 0,
    method TEXT DEFAULT 'Cash',
    status TEXT DEFAULT 'Settled',
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. ENABLE RLS AND SET CLEAN PERMISSIVE ACCESS POLICIES FOR DARZZY PIN AUTH
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Darzzy Customers Access" ON public.customers;
CREATE POLICY "Darzzy Customers Access" ON public.customers FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Darzzy Measurements Access" ON public.measurements;
CREATE POLICY "Darzzy Measurements Access" ON public.measurements FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Darzzy Orders Access" ON public.orders;
CREATE POLICY "Darzzy Orders Access" ON public.orders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Darzzy Payments Access" ON public.payments;
CREATE POLICY "Darzzy Payments Access" ON public.payments FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Darzzy Businesses Access" ON public.businesses;
CREATE POLICY "Darzzy Businesses Access" ON public.businesses FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Darzzy Applications Access" ON public.business_applications;
CREATE POLICY "Darzzy Applications Access" ON public.business_applications FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Darzzy Settings Access" ON public.platform_settings;
CREATE POLICY "Darzzy Settings Access" ON public.platform_settings FOR ALL USING (true) WITH CHECK (true);

-- 5. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_customers_business_id ON public.customers(business_id);
CREATE INDEX IF NOT EXISTS idx_customers_mobile ON public.customers(mobile);
CREATE INDEX IF NOT EXISTS idx_measurements_customer_id ON public.measurements(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_business_id ON public.orders(business_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments(customer_id);

-- 6. SETUP DEFAULT SUPER ADMIN CREDENTIALS
INSERT INTO public.platform_settings (key, value, updated_at)
VALUES 
    ('super_admin_pin', '"786786"'::jsonb, now()),
    ('super_admin_password', '"dz78678600"'::jsonb, now()),
    ('deleted_business_keys', '[]'::jsonb, now()),
    ('subscription_upgrade_requests', '[]'::jsonb, now())
ON CONFLICT (key) DO UPDATE 
SET value = EXCLUDED.value, updated_at = now();

SELECT 'DARZZY DATABASE ARCHITECTURE CLEANUP COMPLETED SUCCESSFULLY!' AS result;
