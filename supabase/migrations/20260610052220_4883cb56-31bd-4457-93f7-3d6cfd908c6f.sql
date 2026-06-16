CREATE TABLE IF NOT EXISTS public.merchant_availability_defaults (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL DEFAULT '09:00',
  end_time time NOT NULL DEFAULT '17:00',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, day_of_week)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchant_availability_defaults TO authenticated;
GRANT SELECT ON public.merchant_availability_defaults TO anon;
GRANT ALL ON public.merchant_availability_defaults TO service_role;

ALTER TABLE public.merchant_availability_defaults ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read merchant defaults"
  ON public.merchant_availability_defaults FOR SELECT
  USING (true);

CREATE POLICY "Authenticated manage merchant defaults"
  ON public.merchant_availability_defaults FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE TRIGGER mad_set_updated_at
  BEFORE UPDATE ON public.merchant_availability_defaults
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();