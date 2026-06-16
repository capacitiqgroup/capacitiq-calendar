
-- 1. Add owner column to merchants
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS merchants_owner_user_id_idx ON public.merchants(owner_user_id);

-- 2. Helper: is the calling user the owner of the given merchant?
CREATE OR REPLACE FUNCTION public.is_merchant_owner(_merchant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.merchants
    WHERE id = _merchant_id AND owner_user_id = auth.uid()
  )
$$;

-- 3. Drop all "open access" policies
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname FROM pg_policies WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

-- 4. Ensure RLS on every public table
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_availability_defaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slot_holds ENABLE ROW LEVEL SECURITY;

-- 5. Grants
GRANT SELECT ON public.merchants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchants TO authenticated;
GRANT ALL ON public.merchants TO service_role;

GRANT SELECT ON public.services TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;

GRANT SELECT ON public.staff_members TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_members TO authenticated;
GRANT ALL ON public.staff_members TO service_role;

GRANT SELECT ON public.service_staff TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_staff TO authenticated;
GRANT ALL ON public.service_staff TO service_role;

GRANT SELECT ON public.availability_rules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_rules TO authenticated;
GRANT ALL ON public.availability_rules TO service_role;

GRANT SELECT ON public.availability_exceptions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_exceptions TO authenticated;
GRANT ALL ON public.availability_exceptions TO service_role;

GRANT SELECT ON public.time_off TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.time_off TO authenticated;
GRANT ALL ON public.time_off TO service_role;

GRANT SELECT ON public.merchant_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchant_settings TO authenticated;
GRANT ALL ON public.merchant_settings TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchant_availability_defaults TO authenticated;
GRANT ALL ON public.merchant_availability_defaults TO service_role;

GRANT INSERT ON public.contacts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contacts TO authenticated;
GRANT ALL ON public.contacts TO service_role;

GRANT INSERT ON public.bookings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.slot_holds TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.slot_holds TO authenticated;
GRANT ALL ON public.slot_holds TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_payments TO authenticated;
GRANT ALL ON public.booking_payments TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_activity TO authenticated;
GRANT ALL ON public.booking_activity TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

-- 6. RLS policies

-- merchants: anon can read (needed for /book/:slug); owners full control over own row; authenticated can insert claiming themselves
CREATE POLICY "Anyone can view merchants" ON public.merchants FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners can insert their merchant" ON public.merchants FOR INSERT TO authenticated WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Owners can update their merchant" ON public.merchants FOR UPDATE TO authenticated USING (owner_user_id = auth.uid()) WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Owners can delete their merchant" ON public.merchants FOR DELETE TO authenticated USING (owner_user_id = auth.uid());

-- services
CREATE POLICY "Anyone can view services" ON public.services FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage services" ON public.services FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- staff_members
CREATE POLICY "Anyone can view staff" ON public.staff_members FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage staff" ON public.staff_members FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- service_staff (no merchant_id directly, derive via service)
CREATE POLICY "Anyone can view service_staff" ON public.service_staff FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage service_staff" ON public.service_staff
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.services s WHERE s.id = service_staff.service_id AND public.is_merchant_owner(s.merchant_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.services s WHERE s.id = service_staff.service_id AND public.is_merchant_owner(s.merchant_id)));

-- availability_rules
CREATE POLICY "Anyone can view availability_rules" ON public.availability_rules FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage availability_rules" ON public.availability_rules FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- availability_exceptions
CREATE POLICY "Anyone can view availability_exceptions" ON public.availability_exceptions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage availability_exceptions" ON public.availability_exceptions FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- time_off
CREATE POLICY "Anyone can view time_off" ON public.time_off FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage time_off" ON public.time_off FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- merchant_settings
CREATE POLICY "Anyone can view merchant_settings" ON public.merchant_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners manage merchant_settings" ON public.merchant_settings FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- merchant_availability_defaults
CREATE POLICY "Owners manage merchant_availability_defaults" ON public.merchant_availability_defaults FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- contacts: anon can INSERT (booking page creates contact); owners manage their own
CREATE POLICY "Public can create contacts" ON public.contacts FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Owners manage contacts" ON public.contacts FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- bookings: anon can INSERT (booking page); owners manage their own
CREATE POLICY "Public can create bookings" ON public.bookings FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Owners manage bookings" ON public.bookings FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- slot_holds: public can manage holds (required for booking flow); owners can manage their own
CREATE POLICY "Public can manage own slot holds" ON public.slot_holds FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Owners manage slot holds" ON public.slot_holds FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- booking_payments: owners only
CREATE POLICY "Owners manage booking_payments" ON public.booking_payments FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- booking_activity: owners only
CREATE POLICY "Owners manage booking_activity" ON public.booking_activity FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- notifications: owners only
CREATE POLICY "Owners manage notifications" ON public.notifications FOR ALL TO authenticated USING (public.is_merchant_owner(merchant_id)) WITH CHECK (public.is_merchant_owner(merchant_id));

-- 7. Lock down SECURITY DEFINER helpers
REVOKE EXECUTE ON FUNCTION public.is_merchant_owner(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_merchant_owner(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- 8. Auto-create a merchant on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_slug text;
  final_slug text;
  attempt int := 0;
BEGIN
  base_slug := lower(regexp_replace(coalesce(split_part(NEW.email, '@', 1), 'merchant'), '[^a-z0-9]+', '-', 'g'));
  IF base_slug = '' OR base_slug IS NULL THEN base_slug := 'merchant'; END IF;
  final_slug := base_slug;
  WHILE EXISTS (SELECT 1 FROM public.merchants WHERE slug = final_slug) LOOP
    attempt := attempt + 1;
    final_slug := base_slug || '-' || attempt::text;
  END LOOP;

  INSERT INTO public.merchants (owner_user_id, business_name, email, slug, currency, timezone, auto_confirm, max_advance_days, min_advance_notice_minutes)
  VALUES (NEW.id, 'My Business', NEW.email, final_slug, 'ZAR', 'Africa/Johannesburg', true, 60, 60);

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
