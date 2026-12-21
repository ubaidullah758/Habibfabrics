-- =========================================================================
-- HABIB FABRICS — DEDICATED CLIENT MODE (REMOVE ALL SUBSCRIPTION LIMITS)
-- Run this once in Supabase SQL Editor to permanently disable all plan gates
-- =========================================================================

-- 1. Drop all subscription / plan enforcement triggers
DROP TRIGGER IF EXISTS staff_subscription_feature ON public.staff_members;
DROP TRIGGER IF EXISTS customers_subscription_limit ON public.customers;
DROP TRIGGER IF EXISTS orders_subscription_limit ON public.orders;
DROP TRIGGER IF EXISTS trg_check_starter_customer_limit ON public.customers;
DROP TRIGGER IF EXISTS trg_check_plan_customer_limit ON public.customers;
DROP TRIGGER IF EXISTS trg_check_starter_monthly_order_limit ON public.orders;
DROP TRIGGER IF EXISTS trg_check_plan_monthly_order_limit ON public.orders;

-- 2. Upgrade existing business records to unlimited Business plan (safe if table/col exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'businesses' AND column_name = 'subscription_plan'
  ) THEN
    UPDATE public.businesses SET subscription_plan = 'business';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'business_subscriptions'
  ) THEN
    UPDATE public.business_subscriptions
    SET plan_id = 'business',
        status = 'active';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'business_applications' AND column_name = 'subscription_plan'
  ) THEN
    UPDATE public.business_applications SET subscription_plan = 'business';
  END IF;
END $$;
