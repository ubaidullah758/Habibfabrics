-- ============================================================
-- DARZZY STEP 3B — MEASUREMENTS PERSISTENCE
-- Run this after the existing Step 3 is installed.
-- ============================================================

ALTER TABLE public.measurements
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.measurements
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.measurements
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Prevent two active records for the same customer + garment.
CREATE UNIQUE INDEX IF NOT EXISTS measurements_one_active_per_garment_idx
ON public.measurements(customer_id, lower(garment_type))
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS measurements_customer_history_idx
ON public.measurements(customer_id, updated_at DESC);

-- Existing rows are considered active unless explicitly archived.
UPDATE public.measurements
SET is_active = true
WHERE is_active IS NULL;

-- Verify the important columns/index behavior.
SELECT
  column_name,
  data_type,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'measurements'
ORDER BY ordinal_position;
