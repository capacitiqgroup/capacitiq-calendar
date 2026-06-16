// Reminder dispatcher — invoked every 30 min by Supabase pg_cron.
// Sends 24h and 2h reminder emails, flips reminder_sent_24h / reminder_sent_2h
// to true so duplicates can't be sent regardless of run cadence.
//
// SECURITY: Requires `Authorization: Bearer ${CRON_SECRET}` header on every
// call. Without it the endpoint returns 401 so the public URL can't be used
// to spam customers or burn email quota.
import { createFileRoute } from "@tanstack/react-router";

function timingSafeEqualStr(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function authorize(request: Request): Response | null {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return new Response("CRON_SECRET not configured", { status: 503 });
  }
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!token || !timingSafeEqualStr(token, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  return null;
}

export const Route = createFileRoute("/api/public/cron/send-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = authorize(request);
        if (denied) return denied;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendBookingEmailInternal } = await import("@/lib/emails-internal.server");

        const now = new Date();
        const in25h = new Date(now.getTime() + 25 * 60 * 60 * 1000);
        const in2_5h = new Date(now.getTime() + 2.5 * 60 * 60 * 1000);

        const { data: due24 } = await supabaseAdmin
          .from("bookings")
          .select("id, contact_id, starts_at, status, reminder_sent_24h")
          .eq("status", "confirmed")
          .eq("reminder_sent_24h", false)
          .gte("starts_at", now.toISOString())
          .lte("starts_at", in25h.toISOString())
          .limit(200);

        const { data: due2 } = await supabaseAdmin
          .from("bookings")
          .select("id, contact_id, starts_at, status, reminder_sent_2h")
          .eq("status", "confirmed")
          .eq("reminder_sent_2h", false)
          .gte("starts_at", now.toISOString())
          .lte("starts_at", in2_5h.toISOString())
          .limit(200);

        const results = { sent_24h: 0, sent_2h: 0, errors: [] as string[] };

        for (const b of due24 ?? []) {
          try {
            await sendBookingEmailInternal({ booking_id: b.id, type: "reminder_24h" });
            await supabaseAdmin.from("bookings").update({ reminder_sent_24h: true }).eq("id", b.id);
            results.sent_24h++;
          } catch (e: any) {
            results.errors.push(`24h ${b.id}: ${e?.message ?? e}`);
            if (String(e?.message ?? "").includes("no_email")) {
              await supabaseAdmin.from("bookings").update({ reminder_sent_24h: true }).eq("id", b.id);
            }
          }
        }

        for (const b of due2 ?? []) {
          try {
            await sendBookingEmailInternal({ booking_id: b.id, type: "reminder_2h" });
            await supabaseAdmin.from("bookings").update({ reminder_sent_2h: true }).eq("id", b.id);
            results.sent_2h++;
          } catch (e: any) {
            results.errors.push(`2h ${b.id}: ${e?.message ?? e}`);
            if (String(e?.message ?? "").includes("no_email")) {
              await supabaseAdmin.from("bookings").update({ reminder_sent_2h: true }).eq("id", b.id);
            }
          }
        }

        return Response.json({ ok: true, ...results, ran_at: now.toISOString() });
      },
      GET: async ({ request }) => {
        const denied = authorize(request);
        if (denied) return denied;
        return Response.json({ ok: true, hint: "POST with Authorization: Bearer <CRON_SECRET> to run" });
      },
    },
  },
});
