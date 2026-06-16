
-- ===== Column additions =====
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS no_show_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS amount_paid_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS rescheduled_from_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL;

ALTER TABLE public.services ADD COLUMN IF NOT EXISTS booking_link TEXT;
UPDATE public.services SET booking_link = encode(gen_random_bytes(8), 'hex') WHERE booking_link IS NULL;
ALTER TABLE public.services ALTER COLUMN booking_link SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS services_booking_link_key ON public.services(booking_link);

ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS booking_page_title TEXT;
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS booking_page_description TEXT;
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS booking_confirmation_message TEXT;
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS cancellation_policy TEXT;
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS auto_confirm BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS min_advance_notice_minutes INTEGER NOT NULL DEFAULT 60;
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS max_advance_days INTEGER NOT NULL DEFAULT 60;

-- ===== availability_exceptions =====
CREATE TABLE IF NOT EXISTS public.availability_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES public.staff_members(id) ON DELETE CASCADE,
  exception_date DATE NOT NULL,
  exception_type TEXT NOT NULL CHECK (exception_type IN ('unavailable','custom_hours')),
  start_time TIME,
  end_time TIME,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_exceptions TO anon, authenticated;
GRANT ALL ON public.availability_exceptions TO service_role;
ALTER TABLE public.availability_exceptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "open access" ON public.availability_exceptions FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_avail_exc_staff_date ON public.availability_exceptions(staff_id, exception_date);

-- ===== slot_holds =====
CREATE TABLE IF NOT EXISTS public.slot_holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES public.staff_members(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  session_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.slot_holds TO anon, authenticated;
GRANT ALL ON public.slot_holds TO service_role;
ALTER TABLE public.slot_holds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "open access" ON public.slot_holds FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_slot_holds_staff_time ON public.slot_holds(staff_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_slot_holds_expires ON public.slot_holds(expires_at);

-- ===== booking_activity =====
CREATE TABLE IF NOT EXISTS public.booking_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_activity TO anon, authenticated;
GRANT ALL ON public.booking_activity TO service_role;
ALTER TABLE public.booking_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "open access" ON public.booking_activity FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_booking_activity_booking ON public.booking_activity(booking_id, created_at DESC);

-- ===== booking_payments =====
CREATE TABLE IF NOT EXISTS public.booking_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_payments TO anon, authenticated;
GRANT ALL ON public.booking_payments TO service_role;
ALTER TABLE public.booking_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "open access" ON public.booking_payments FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_booking_payments_booking ON public.booking_payments(booking_id);

-- ===== Seed demo merchant (only if empty) =====
INSERT INTO public.merchants (business_name, email, slug, timezone, currency, brand_color, booking_page_title, booking_page_description, booking_confirmation_message, cancellation_policy, auto_confirm, min_advance_notice_minutes, max_advance_days)
SELECT 'Bella Hair Studio', 'hello@bellahair.co.za', 'bella-hair', 'Africa/Johannesburg', 'ZAR', '#0B4650',
       'Book with Bella Hair Studio', 'Choose a service, pick a time, and we''ll see you soon.',
       'Your booking is confirmed. We look forward to seeing you.',
       'Free cancellation up to 24 hours before your appointment.',
       true, 60, 60
WHERE NOT EXISTS (SELECT 1 FROM public.merchants);
