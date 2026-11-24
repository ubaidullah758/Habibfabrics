-- DARZZY STEP 3C: Orders + stable customer/order numbers

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS customer_number integer;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_number integer;

-- Backfill existing customers per business in creation order.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY business_id ORDER BY created_at, id) AS rn
  FROM public.customers
  WHERE customer_number IS NULL
)
UPDATE public.customers c
SET customer_number = ranked.rn
FROM ranked
WHERE c.id = ranked.id;

-- Backfill existing orders per business in creation order.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY business_id ORDER BY created_at, id) AS rn
  FROM public.orders
  WHERE order_number IS NULL
)
UPDATE public.orders o
SET order_number = ranked.rn
FROM ranked
WHERE o.id = ranked.id;

CREATE UNIQUE INDEX IF NOT EXISTS customers_business_number_uidx
ON public.customers(business_id, customer_number)
WHERE customer_number IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS orders_business_number_uidx
ON public.orders(business_id, order_number)
WHERE order_number IS NOT NULL;

-- Assign the next stable customer number on insert.
CREATE OR REPLACE FUNCTION public.assign_customer_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.customer_number IS NULL THEN
    SELECT COALESCE(MAX(customer_number), 0) + 1
    INTO NEW.customer_number
    FROM public.customers
    WHERE business_id = NEW.business_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS customers_assign_number ON public.customers;
CREATE TRIGGER customers_assign_number
BEFORE INSERT ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.assign_customer_number();

-- Assign the next stable order number on insert.
CREATE OR REPLACE FUNCTION public.assign_order_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.order_number IS NULL THEN
    SELECT COALESCE(MAX(order_number), 0) + 1
    INTO NEW.order_number
    FROM public.orders
    WHERE business_id = NEW.business_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_assign_number ON public.orders;
CREATE TRIGGER orders_assign_number
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.assign_order_number();
