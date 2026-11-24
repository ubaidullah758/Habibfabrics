-- ==============================================================================
-- DARZZY FIX: FIX BROKEN TRIGGER (relation "public.tailor_subscriptions" does not exist)
-- ==============================================================================
-- Paste and Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/njobsromywbjykahutya/sql

-- 1. DROP BROKEN TRIGGERS
DROP TRIGGER IF EXISTS trg_check_plan_customer_limit ON public.customers;
DROP TRIGGER IF EXISTS trg_check_starter_customer_limit ON public.customers;
DROP TRIGGER IF EXISTS trg_check_plan_monthly_order_limit ON public.orders;
DROP TRIGGER IF EXISTS trg_check_starter_monthly_order_limit ON public.orders;

-- 2. CREATE COMPATIBILITY TABLE IF ANY OLD FUNCTION REFERENCES IT
CREATE TABLE IF NOT EXISTS public.tailor_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    plan_id TEXT DEFAULT 'starter',
    status TEXT DEFAULT 'active',
    customer_limit INT DEFAULT 500,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS & Full Access on tailor_subscriptions
ALTER TABLE public.tailor_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tailor_subscriptions_access" ON public.tailor_subscriptions;
CREATE POLICY "tailor_subscriptions_access" ON public.tailor_subscriptions FOR ALL USING (true) WITH CHECK (true);

-- 3. RECREATE SAFE FUNCTIONS USING public.subscriptions (Real Table)
CREATE OR REPLACE FUNCTION public.check_plan_customer_limit()
RETURNS TRIGGER AS $$
DECLARE
    v_plan TEXT := 'starter';
    v_count INT := 0;
BEGIN
    -- Query real subscriptions table
    SELECT LOWER(plan_id) INTO v_plan
    FROM public.subscriptions
    WHERE business_id = NEW.business_id
    ORDER BY updated_at DESC
    LIMIT 1;

    IF v_plan IS NULL OR v_plan = 'starter' THEN
        SELECT COUNT(*) INTO v_count
        FROM public.customers
        WHERE business_id = NEW.business_id;

        IF v_count >= 30 THEN
            RAISE EXCEPTION 'Customer limit reached (30/30). Please upgrade to Professional or Business plan to add more customers.';
        END IF;
    ELSIF v_plan = 'professional' THEN
        SELECT COUNT(*) INTO v_count
        FROM public.customers
        WHERE business_id = NEW.business_id;

        IF v_count >= 100 THEN
            RAISE EXCEPTION 'Customer limit reached (100/100). Please upgrade to Business plan to add unlimited customers.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.check_plan_monthly_order_limit()
RETURNS TRIGGER AS $$
DECLARE
    v_plan TEXT := 'starter';
    v_count INT := 0;
    v_month_start TIMESTAMPTZ := date_trunc('month', now());
BEGIN
    SELECT LOWER(plan_id) INTO v_plan
    FROM public.subscriptions
    WHERE business_id = NEW.business_id
    ORDER BY updated_at DESC
    LIMIT 1;

    IF v_plan IS NULL OR v_plan = 'starter' THEN
        SELECT COUNT(*) INTO v_count
        FROM public.orders
        WHERE business_id = NEW.business_id
          AND created_at >= v_month_start;

        IF v_count >= 30 THEN
            RAISE EXCEPTION 'Monthly order limit reached (30/30). Please upgrade to Professional or Business plan to continue taking orders.';
        END IF;
    ELSIF v_plan = 'professional' THEN
        SELECT COUNT(*) INTO v_count
        FROM public.orders
        WHERE business_id = NEW.business_id
          AND created_at >= v_month_start;

        IF v_count >= 100 THEN
            RAISE EXCEPTION 'Monthly order limit reached (100/100). Please upgrade to Business plan for unlimited monthly orders.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. RECREATE TRIGGERS
CREATE TRIGGER trg_check_plan_customer_limit
    BEFORE INSERT ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION public.check_plan_customer_limit();

CREATE TRIGGER trg_check_plan_monthly_order_limit
    BEFORE INSERT ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.check_plan_monthly_order_limit();

-- 5. ENSURE RLS POLICIES FOR CUSTOMERS, ORDERS, MEASUREMENTS, PAYMENTS ARE OPEN & WORKING
DROP POLICY IF EXISTS "Customers open access" ON public.customers;
CREATE POLICY "Customers open access" ON public.customers FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Orders open access" ON public.orders;
CREATE POLICY "Orders open access" ON public.orders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Measurements open access" ON public.measurements;
CREATE POLICY "Measurements open access" ON public.measurements FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Payments open access" ON public.payments;
CREATE POLICY "Payments open access" ON public.payments FOR ALL USING (true) WITH CHECK (true);
