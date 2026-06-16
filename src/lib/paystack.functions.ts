// Paystack payment-link generation. Authenticated wrapper — requires the
// signed-in merchant owner to own the booking. Uses admin client only after
// the ownership check passes via RLS.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const InputSchema = z.object({
  booking_id: z.string().uuid(),
});

export const generateBookingPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
    if (!PAYSTACK_SECRET_KEY) throw new Error("PAYSTACK_SECRET_KEY is not configured");

    // Ownership check via authenticated client + RLS.
    const { data: ownedBooking, error: ownErr } = await context.supabase
      .from("bookings").select("id, merchant_id").eq("id", data.booking_id).maybeSingle();
    if (ownErr) throw new Error(ownErr.message);
    if (!ownedBooking) throw new Error("Booking not found or not owned by caller");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: booking, error: bErr } = await supabaseAdmin
      .from("bookings")
      .select("id, merchant_id, contact_id, price_cents, amount_paid_cents, currency, paystack_reference, paystack_payment_url, status")
      .eq("id", data.booking_id)
      .single();
    if (bErr || !booking) throw new Error(bErr?.message ?? "Booking not found");

    if (booking.paystack_payment_url && booking.paystack_reference) {
      return { authorization_url: booking.paystack_payment_url, reference: booking.paystack_reference, reused: true };
    }

    if (!booking.contact_id) throw new Error("Booking has no contact");
    const { data: contact } = await supabaseAdmin
      .from("contacts").select("email, name").eq("id", booking.contact_id).single();
    if (!contact?.email) throw new Error("Contact has no email for Paystack checkout");

    const { data: merchant } = await supabaseAdmin
      .from("merchants").select("business_name, email").eq("id", booking.merchant_id).single();

    const amountOutstanding = Math.max(0, (booking.price_cents ?? 0) - (booking.amount_paid_cents ?? 0));
    if (amountOutstanding <= 0) throw new Error("Nothing to pay");

    const ts = Date.now();
    const refRaw = `BKG-${booking.id}-${ts}`.replace(/[^A-Za-z0-9-]/g, "-");

    const psBody: Record<string, unknown> = {
      email: contact.email,
      amount: amountOutstanding,
      currency: booking.currency || "ZAR",
      reference: refRaw,
      metadata: { booking_id: booking.id, merchant_id: booking.merchant_id, business_name: merchant?.business_name },
    };

    const resp = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(psBody),
    });
    const json = await resp.json() as any;
    if (!resp.ok || !json?.status) {
      throw new Error(json?.message ?? `Paystack init failed (${resp.status})`);
    }

    const authorization_url: string = json.data.authorization_url;
    const reference: string = json.data.reference;

    await supabaseAdmin.from("bookings")
      .update({ paystack_payment_url: authorization_url, paystack_reference: reference })
      .eq("id", booking.id);

    await supabaseAdmin.from("booking_activity").insert({
      booking_id: booking.id,
      merchant_id: booking.merchant_id,
      activity_type: "payment_link_generated",
      description: `Paystack payment link generated (${reference})`,
    });

    return { authorization_url, reference, reused: false };
  });
