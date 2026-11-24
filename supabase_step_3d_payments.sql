-- ============================================================
-- DARZZY STEP 3D
-- Real Payments + order balance synchronization
-- ============================================================

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_number integer;

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY business_id ORDER BY payment_date, id) AS rn
  FROM public.payments
  WHERE payment_number IS NULL
)
UPDATE public.payments p
SET payment_number = ranked.rn
FROM ranked
WHERE p.id = ranked.id;

CREATE UNIQUE INDEX IF NOT EXISTS payments_business_number_uidx
ON public.payments (business_id, payment_number)
WHERE payment_number IS NOT NULL;

-- Assign a short receipt number per business.
CREATE OR REPLACE FUNCTION public.assign_payment_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_number IS NULL THEN
    SELECT COALESCE(MAX(payment_number), 0) + 1
      INTO NEW.payment_number
      FROM public.payments
     WHERE business_id = NEW.business_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payments_assign_number ON public.payments;
CREATE TRIGGER payments_assign_number
BEFORE INSERT ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.assign_payment_number();

-- Record a payment atomically: validate ownership, insert receipt,
-- then update the order's paid amount from the payment ledger.
CREATE OR REPLACE FUNCTION public.record_payment(
  p_business_id uuid,
  p_order_id uuid,
  p_customer_id uuid,
  p_amount numeric,
  p_method public.payment_method,
  p_note text DEFAULT NULL
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_payment public.payments%ROWTYPE;
  v_new_paid numeric;
  v_status public.payment_status;
BEGIN
  IF NOT (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.businesses
      WHERE id = p_business_id
        AND owner_id = auth.uid()
        AND account_status = 'active'
    )
  ) THEN
    RAISE EXCEPTION 'You are not authorized to record payments for this business.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
    AND business_id = p_business_id
    AND customer_id = p_customer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order was not found for this business and customer.';
  END IF;

  IF p_amount > GREATEST(0, v_order.total_amount - v_order.paid_amount) THEN
    RAISE EXCEPTION 'Payment cannot exceed the outstanding balance.';
  END IF;

  v_new_paid := LEAST(v_order.total_amount, v_order.paid_amount + p_amount);
  v_status := CASE
    WHEN v_new_paid >= v_order.total_amount AND v_order.total_amount > 0
      THEN 'Settled'::public.payment_status
    WHEN v_order.paid_amount = 0
      THEN 'Advance Deposit'::public.payment_status
    ELSE 'Partial Advance'::public.payment_status
  END;

  INSERT INTO public.payments (
    business_id,
    order_id,
    customer_id,
    payment_date,
    amount,
    method,
    status,
    note
  )
  VALUES (
    p_business_id,
    p_order_id,
    p_customer_id,
    now(),
    p_amount,
    p_method,
    v_status,
    NULLIF(trim(p_note), '')
  )
  RETURNING * INTO v_payment;

  UPDATE public.orders
     SET paid_amount = v_new_paid,
         updated_at = now()
   WHERE id = p_order_id
     AND business_id = p_business_id;

  RETURN v_payment;
END;
$$;

-- Remove a payment and recalculate the order balance from the remaining
-- payment ledger. This intentionally does not change order production status.
CREATE OR REPLACE FUNCTION public.delete_payment(
  p_business_id uuid,
  p_payment_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_customer_id uuid;
  v_paid numeric;
BEGIN
  IF NOT (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.businesses
      WHERE id = p_business_id
        AND owner_id = auth.uid()
        AND account_status = 'active'
    )
  ) THEN
    RAISE EXCEPTION 'You are not authorized to remove payments for this business.';
  END IF;

  SELECT order_id, customer_id
    INTO v_order_id, v_customer_id
    FROM public.payments
   WHERE id = p_payment_id
     AND business_id = p_business_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  DELETE FROM public.payments
   WHERE id = p_payment_id
     AND business_id = p_business_id;

  SELECT COALESCE(SUM(amount), 0)
    INTO v_paid
    FROM public.payments
   WHERE order_id = v_order_id
     AND business_id = p_business_id;

  UPDATE public.orders
     SET paid_amount = LEAST(total_amount, v_paid),
         updated_at = now()
   WHERE id = v_order_id
     AND business_id = p_business_id
     AND customer_id = v_customer_id;

  RETURN true;
END;
$$;

-- Existing order balances created before Step 3D are left intact.
-- New payments will be the authoritative ledger for their subsequent balance changes.

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'payments'
ORDER BY ordinal_position;

SELECT id, business_id, payment_number, order_id, customer_id, amount, method, status
FROM public.payments
ORDER BY payment_date DESC;

-- ============================================================
-- STEP 3D SQL COMPLETE
-- ============================================================
