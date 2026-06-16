// Paystack webhook receiver.
// Uses /api/public/* so the published-site auth gate doesn't block external callers.
// Configure in Paystack dashboard:
//   https://project--80891a40-f2bd-42bf-a486-d7cb7fb5b518.lovable.app/api/public/webhooks/paystack
import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";

export const Route = createFileRoute("/api/public/webhooks/paystack")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.PAYSTACK_SECRET_KEY;
        if (!secret) return new Response("Paystack not configured", { status: 500 });

        const raw = await request.text();
        const sig = request.headers.get("x-paystack-signature") ?? "";
        const expected = createHmac("sha512", secret).update(raw).digest("hex");
        const a = Buffer.from(sig);
        const b = Buffer.from(expected);
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return new Response("invalid signature", { status: 401 });
        }

        let event: any;
        try { event = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        if (event?.event === "charge.success") {
          const reference: string | undefined = event?.data?.reference;
          const amountCents: number = event?.data?.amount ?? 0;
          const channel: string = event?.data?.channel ?? "paystack";
          if (!reference) return new Response("missing reference", { status: 400 });

          const { data: booking } = await supabaseAdmin
            .from("bookings")
            .select("id, merchant_id, contact_id, price_cents, amount_paid_cents, status")
            .eq("paystack_reference", reference)
            .maybeSingle();

          if (!booking) return new Response("ok"); // unknown reference — acknowledge

          const newPaid = (booking.amount_paid_cents ?? 0) + amountCents;
          const fullyPaid = newPaid >= (booking.price_cents ?? 0);
          const nextPaymentStatus = fullyPaid ? "paid" : "partial";
          const nextStatus = booking.status === "pending" ? "confirmed" : booking.status;

          await supabaseAdmin
            .from("bookings")
            .update({
              amount_paid_cents: newPaid,
              payment_status: nextPaymentStatus,
              status: nextStatus,
            })
            .eq("id", booking.id);

          await supabaseAdmin.from("booking_payments").insert({
            booking_id: booking.id,
            merchant_id: booking.merchant_id,
            amount_cents: amountCents,
            payment_method: channel,
            payment_date: new Date().toISOString(),
            reference,
            notes: "Paystack webhook",
          });

          if (booking.contact_id) {
            const { data: c } = await supabaseAdmin
              .from("contacts").select("total_spent_cents").eq("id", booking.contact_id).single();
            await supabaseAdmin
              .from("contacts")
              .update({ total_spent_cents: (c?.total_spent_cents ?? 0) + amountCents })
              .eq("id", booking.contact_id);
          }

          await supabaseAdmin.from("booking_activity").insert({
            booking_id: booking.id,
            merchant_id: booking.merchant_id,
            activity_type: "payment_received",
            description: `Paystack payment ${(amountCents / 100).toFixed(2)} (${reference})`,
          });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
