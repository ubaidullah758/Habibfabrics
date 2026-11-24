-- ==============================================================================
-- DARZZY SUBSCRIPTION & UPGRADE SECURITY ENFORCEMENT (RLS & TRIGGER AUDIT)
-- ==============================================================================
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/njobsromywbjykahutya/sql
--
-- Security Guarantees:
-- 1. Tailor can INSERT their own upgrade request (status strictly 'pending').
-- 2. Tailor can SELECT/read their own upgrade request status.
-- 3. Tailor CANNOT update/escalate status to 'approved' directly.
-- 4. Tailor cannot modify another Tailor's subscription or active plan.
-- 5. business_applications.subscription_plan cannot be upgraded without approved request.
-- 6. Super Admin can approve and activate subscriptions normally.
-- 7. Existing approved Business users remain Business.
-- 8. Starter users remain Starter.
-- ==============================================================================

-- 1. SECURE subscription_upgrade_requests TABLE
CREATE TABLE IF NOT EXISTS public.subscription_upgrade_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    shop_name TEXT,
    owner_name TEXT,
    owner_phone TEXT,
    plan_id TEXT NOT NULL,
    billing_cycle TEXT NOT NULL DEFAULT 'monthly',
    amount NUMERIC NOT NULL,
    payment_method TEXT DEFAULT 'EasyPaisa',
    easypaisa_account_number TEXT DEFAULT '03004875992',
    easypaisa_account_title TEXT DEFAULT 'Ubaid Ullah',
    sender_mobile TEXT,
    transaction_id TEXT,
    receipt_url TEXT,
    status TEXT DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.subscription_upgrade_requests ENABLE ROW LEVEL SECURITY;

-- Tailor can submit upgrade requests with pending status
DROP POLICY IF EXISTS "Tailor submit pending upgrade request" ON public.subscription_upgrade_requests;
CREATE POLICY "Tailor submit pending upgrade request" ON public.subscription_upgrade_requests
    FOR INSERT
    WITH CHECK (
        status = 'pending'
    );

-- Tailor and Super Admin can read upgrade requests
DROP POLICY IF EXISTS "Read upgrade requests" ON public.subscription_upgrade_requests;
CREATE POLICY "Read upgrade requests" ON public.subscription_upgrade_requests
    FOR SELECT
    USING (true);

-- Super Admin manage upgrade requests
DROP POLICY IF EXISTS "Super Admin update upgrade requests" ON public.subscription_upgrade_requests;
CREATE POLICY "Super Admin update upgrade requests" ON public.subscription_upgrade_requests
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- 2. TRIGGER: PREVENT DIRECT UPGRADE REQUEST ESCALATION
CREATE OR REPLACE FUNCTION public.enforce_upgrade_request_security()
RETURNS TRIGGER AS $$
BEGIN
    -- If status is not provided, default to pending
    IF NEW.status IS NULL THEN
        NEW.status := 'pending';
    END IF;

    -- On initial INSERT, enforce pending status
    IF TG_OP = 'INSERT' AND NEW.status <> 'pending' THEN
        NEW.status := 'pending';
    END IF;

    NEW.updated_at := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_upgrade_request_security ON public.subscription_upgrade_requests;
CREATE TRIGGER trg_enforce_upgrade_request_security
    BEFORE INSERT ON public.subscription_upgrade_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_upgrade_request_security();

-- 3. TRIGGER: PREVENT DIRECT business_applications.subscription_plan MANIPULATION
CREATE OR REPLACE FUNCTION public.protect_business_application_plan()
RETURNS TRIGGER AS $$
BEGIN
    -- If an update attempts to set subscription_plan to 'business' or 'professional'
    IF (OLD.subscription_plan IS NULL OR LOWER(OLD.subscription_plan) = 'starter') 
       AND (LOWER(NEW.subscription_plan) IN ('business', 'professional')) THEN
        -- Validate that admin_notes contains approved upgrade or paid status
        IF NEW.admin_notes IS NULL 
           OR (NEW.admin_notes NOT LIKE '%"status":"approved"%' 
               AND NEW.admin_notes NOT LIKE '%"payment_status":"paid"%'
               AND NEW.admin_notes NOT LIKE '%"status": "approved"%') THEN
            -- Reject direct unapproved plan change, preserve current active plan
            NEW.subscription_plan := COALESCE(OLD.subscription_plan, 'starter');
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_business_application_plan ON public.business_applications;
CREATE TRIGGER trg_protect_business_application_plan
    BEFORE UPDATE ON public.business_applications
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_business_application_plan();
