ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS paystack_payment_url text,
  ADD COLUMN IF NOT EXISTS paystack_reference text,
  ADD COLUMN IF NOT EXISTS reminder_sent_24h boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reminder_sent_2h boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_bookings_paystack_reference ON public.bookings(paystack_reference);
CREATE INDEX IF NOT EXISTS idx_bookings_reminders ON public.bookings(starts_at, status) WHERE reminder_sent_24h = false OR reminder_sent_2h = false;