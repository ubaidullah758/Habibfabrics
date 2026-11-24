-- ==============================================================================
-- DARZZY: SUBSCRIPTION PLAN LIMITS, EASYPAISA UPGRADE REQUESTS & DB ENFORCEMENT
-- ==============================================================================

-- 1. Create table for Subscription Upgrade Requests (EasyPaisa 03004875992)
CREATE TABLE IF NOT EXISTS public.subscription_upgrade_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    shop_name TEXT,
    owner_name TEXT,
    owner_phone TEXT,
    plan_id TEXT NOT NULL, -- 'professional' or 'business'
    billing_cycle TEXT NOT NULL DEFAULT 'monthly', -- 'monthly' or 'yearly'
    amount NUMERIC NOT NULL,
    payment_method TEXT DEFAULT 'EasyPaisa',
    easypaisa_account_number TEXT DEFAULT '03004875992',
    easypaisa_account_title TEXT DEFAULT 'Ubaid Ullah',
    sender_mobile TEXT,
    transaction_id TEXT,
    receipt_url TEXT,
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on upgrade requests
ALTER TABLE public.subscription_upgrade_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Upgrade requests full access" ON public.subscription_upgrade_requests;
CREATE POLICY "Upgrade requests full access" ON public.subscription_upgrade_requests
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- 2. Update Subscription Entitlements Function with Starter limits (30 customers, 30 orders/mo)
DROP FUNCTION IF EXISTS public.darzzy_subscription_entitlement(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.darzzy_subscription_entitlement CASCADE;

CREATE OR REPLACE FUNCTION public.darzzy_subscription_entitlement(p_business_id UUID)
RETURNS TABLE (
    plan_id TEXT,
    plan_name TEXT,
    customer_limit INT,
    monthly_order_limit INT,
    can_track_order BOOLEAN,
    can_print_slip BOOLEAN,
    can_advanced_reports BOOLEAN,
    can_manage_staff BOOLEAN,
    can_customer_email_details BOOLEAN,
    is_active BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_plan TEXT := 'starter';
    v_status TEXT := 'active';
BEGIN
    -- 1. Check active subscription in tailor_subscriptions
    SELECT LOWER(sub.plan_id), sub.status INTO v_plan, v_status
    FROM public.tailor_subscriptions sub
    WHERE sub.business_id = p_business_id
    ORDER BY sub.created_at DESC
    LIMIT 1;

    -- 2. Check in subscriptions table if not found or starter
    IF v_plan IS NULL OR v_plan = '' OR v_plan = 'starter' THEN
        SELECT LOWER(sub.plan_id), sub.payment_status INTO v_plan, v_status
        FROM public.subscriptions sub
        WHERE sub.business_id = p_business_id
        ORDER BY sub.updated_at DESC NULLS LAST, sub.created_at DESC NULLS LAST
        LIMIT 1;
    END IF;

    -- 3. Check in businesses table
    IF v_plan IS NULL OR v_plan = '' OR v_plan = 'starter' THEN
        SELECT LOWER(b.subscription_plan) INTO v_plan
        FROM public.businesses b
        WHERE b.id = p_business_id
        LIMIT 1;
    END IF;

    -- 4. Check in business_applications table
    IF v_plan IS NULL OR v_plan = '' OR v_plan = 'starter' THEN
        SELECT LOWER(ba.subscription_plan) INTO v_plan
        FROM public.business_applications ba
        WHERE ba.business_id = p_business_id
        ORDER BY ba.created_at DESC
        LIMIT 1;
    END IF;

    IF v_plan IS NULL OR v_plan = '' THEN
        v_plan := 'starter';
    END IF;

    IF v_plan = 'business' THEN
        RETURN QUERY SELECT
            'business'::TEXT AS plan_id,
            'Business Plan'::TEXT AS plan_name,
            NULL::INT AS customer_limit, -- Unlimited
            NULL::INT AS monthly_order_limit, -- Unlimited
            TRUE AS can_track_order,
            TRUE AS can_print_slip,
            TRUE AS can_advanced_reports,
            TRUE AS can_manage_staff,
            TRUE AS can_customer_email_details,
            TRUE AS is_active;
    ELSIF v_plan = 'professional' THEN
        RETURN QUERY SELECT
            'professional'::TEXT AS plan_id,
            'Professional Plan'::TEXT AS plan_name,
            100::INT AS customer_limit, -- 100 Customers
            100::INT AS monthly_order_limit, -- 100 Orders / month
            TRUE AS can_track_order,
            TRUE AS can_print_slip,
            TRUE AS can_advanced_reports,
            FALSE AS can_manage_staff,
            TRUE AS can_customer_email_details,
            TRUE AS is_active;
    ELSE
        -- Default Free Starter Plan: Strictly 30 customers & 30 orders per month
        RETURN QUERY SELECT
            'starter'::TEXT AS plan_id,
            'Starter Plan (Free)'::TEXT AS plan_name,
            30::INT AS customer_limit,
            30::INT AS monthly_order_limit,
            FALSE AS can_track_order,
            TRUE AS can_print_slip,
            FALSE AS can_advanced_reports,
            FALSE AS can_manage_staff,
            FALSE AS can_customer_email_details,
            TRUE AS is_active;
    END IF;
END;
$$;

-- 3. Database Triggers for Plan Limit Enforcement
CREATE OR REPLACE FUNCTION public.check_plan_customer_limit()
RETURNS TRIGGER AS $$
DECLARE
    v_plan TEXT := 'starter';
    v_count INT := 0;
BEGIN
    SELECT LOWER(plan_id) INTO v_plan
    FROM public.tailor_subscriptions
    WHERE business_id = NEW.business_id
    ORDER BY created_at DESC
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

DROP TRIGGER IF EXISTS trg_check_starter_customer_limit ON public.customers;
DROP TRIGGER IF EXISTS trg_check_plan_customer_limit ON public.customers;
CREATE TRIGGER trg_check_plan_customer_limit
    BEFORE INSERT ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION public.check_plan_customer_limit();

CREATE OR REPLACE FUNCTION public.check_plan_monthly_order_limit()
RETURNS TRIGGER AS $$
DECLARE
    v_plan TEXT := 'starter';
    v_count INT := 0;
    v_month_start TIMESTAMPTZ := date_trunc('month', now());
BEGIN
    SELECT LOWER(plan_id) INTO v_plan
    FROM public.tailor_subscriptions
    WHERE business_id = NEW.business_id
    ORDER BY created_at DESC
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

DROP TRIGGER IF EXISTS trg_check_starter_monthly_order_limit ON public.orders;
DROP TRIGGER IF EXISTS trg_check_plan_monthly_order_limit ON public.orders;
CREATE TRIGGER trg_check_plan_monthly_order_limit
    BEFORE INSERT ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.check_plan_monthly_order_limit();
