// Server-only worker for transactional emails. Imported directly by trusted
// server code (cron route, authenticated server function). Never import this
// from client-reachable modules at module scope — use dynamic import inside
// a server handler body.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type SendBookingEmailInput = {
  booking_id: string;
  type: "confirmation" | "reminder_24h" | "reminder_2h" | "cancellation" | "reschedule";
  previous_starts_at?: string;
};

function fmtDate(d: Date, tz?: string) {
  return new Intl.DateTimeFormat("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz || "Africa/Johannesburg" }).format(d);
}
function fmtTime(d: Date, tz?: string) {
  return new Intl.DateTimeFormat("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz || "Africa/Johannesburg" }).format(d);
}
function money(cents: number, currency = "ZAR") {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency }).format((cents ?? 0) / 100);
}
function escapeHtml(s: string) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
function wrap(inner: string) {
  return `<div style="font-family:Inter,system-ui,sans-serif;color:#111;max-width:560px;margin:0 auto;padding:24px">${inner}</div>`;
}

function buildContent(type: string, ctx: any): { subject: string; html: string } {
  const { service, booking, contact, merchant, staff, starts, settings, previous } = ctx;
  const dateStr = fmtDate(starts, merchant.timezone);
  const timeStr = fmtTime(starts, merchant.timezone);
  const rebook = merchant.slug ? `https://book.capacitiqsites.co.za/${merchant.slug}` : "";
  const contactBlock = `
    <p style="font-size:13px;color:#555;margin-top:24px">
      <strong>${escapeHtml(merchant.business_name ?? "")}</strong><br/>
      ${merchant.email ? `${escapeHtml(merchant.email)}<br/>` : ""}
      ${merchant.phone ? `${escapeHtml(merchant.phone)}<br/>` : ""}
    </p>`;
  const baseSummary = `
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <tr><td style="padding:6px 0;color:#666">Service</td><td style="padding:6px 0"><strong>${escapeHtml(service.name)}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#666">Date</td><td style="padding:6px 0">${dateStr}</td></tr>
      <tr><td style="padding:6px 0;color:#666">Time</td><td style="padding:6px 0">${timeStr}</td></tr>
      <tr><td style="padding:6px 0;color:#666">Duration</td><td style="padding:6px 0">${service.duration_minutes} minutes</td></tr>
      ${staff ? `<tr><td style="padding:6px 0;color:#666">With</td><td style="padding:6px 0">${escapeHtml(staff.full_name)}</td></tr>` : ""}
      <tr><td style="padding:6px 0;color:#666">Price</td><td style="padding:6px 0">${money(booking.price_cents, booking.currency)} · ${escapeHtml(booking.payment_status ?? "unpaid")}</td></tr>
    </table>`;

  if (type === "confirmation") {
    return { subject: `Booking Confirmed — ${service.name} on ${dateStr}`, html: wrap(`<h2 style="margin:0 0 8px">Booking confirmed</h2><p>Hi ${escapeHtml(contact.name ?? "")}, your appointment is booked.</p>${baseSummary}${settings?.cancellation_policy ? `<p style="color:#666;font-size:13px">${escapeHtml(settings.cancellation_policy)}</p>` : ""}${rebook ? `<p><a href="${rebook}" style="background:#0B4650;color:#E6FF2B;padding:10px 16px;border-radius:24px;text-decoration:none;font-weight:600">Book again</a></p>` : ""}${contactBlock}`) };
  }
  if (type === "reminder_24h") {
    return { subject: `Reminder — ${service.name} tomorrow at ${timeStr}`, html: wrap(`<h2 style="margin:0 0 8px">See you tomorrow</h2><p>Hi ${escapeHtml(contact.name ?? "")}, a quick reminder of your appointment.</p>${baseSummary}${service.description ? `<p style="color:#444">${escapeHtml(service.description)}</p>` : ""}${rebook ? `<p><a href="${rebook}">Reschedule or cancel</a></p>` : ""}${contactBlock}`) };
  }
  if (type === "reminder_2h") {
    return { subject: `Your appointment is in 2 hours — ${service.name}`, html: wrap(`<h2 style="margin:0 0 8px">In 2 hours</h2><p>Hi ${escapeHtml(contact.name ?? "")}, your appointment is coming up.</p>${baseSummary}${service.description ? `<p style="color:#444">${escapeHtml(service.description)}</p>` : ""}${contactBlock}`) };
  }
  if (type === "cancellation") {
    return { subject: `Booking Cancelled — ${service.name} on ${dateStr}`, html: wrap(`<h2 style="margin:0 0 8px">Booking cancelled</h2><p>Hi ${escapeHtml(contact.name ?? "")}, your booking has been cancelled.</p>${baseSummary}${(booking.amount_paid_cents ?? 0) > 0 ? `<p>A refund of ${money(booking.amount_paid_cents, booking.currency)} will be processed where applicable.</p>` : ""}${rebook ? `<p><a href="${rebook}">Book again</a></p>` : ""}${contactBlock}`) };
  }
  const prevDate = previous ? fmtDate(new Date(previous), merchant.timezone) : "";
  const prevTime = previous ? fmtTime(new Date(previous), merchant.timezone) : "";
  return { subject: `Your Booking Has Been Rescheduled`, html: wrap(`<h2 style="margin:0 0 8px">Your booking has been rescheduled</h2><p>Hi ${escapeHtml(contact.name ?? "")},</p>${baseSummary}${previous ? `<p style="color:#666">Originally scheduled for ${prevDate} at ${prevTime}.</p>` : ""}<p style="color:#888;font-size:12px">Reference: ${booking.id}</p>${contactBlock}`) };
}

export async function sendBookingEmailInternal(data: SendBookingEmailInput) {
  const MAILBABY_API_KEY = process.env.MAILBABY_API_KEY;
  if (!MAILBABY_API_KEY) throw new Error("MAILBABY_API_KEY is not configured");

  const { data: booking, error: bErr } = await supabaseAdmin
    .from("bookings").select("*").eq("id", data.booking_id).single();
  if (bErr || !booking) throw new Error(bErr?.message ?? "Booking not found");

  const contactId = booking.contact_id as string | null;
  const staffId = booking.staff_id as string | null;
  const [{ data: service }, { data: contact }, { data: merchant }, { data: staff }, { data: settings }] = await Promise.all([
    supabaseAdmin.from("services").select("*").eq("id", booking.service_id as string).single(),
    contactId ? supabaseAdmin.from("contacts").select("*").eq("id", contactId).single() : Promise.resolve({ data: null as any }),
    supabaseAdmin.from("merchants").select("*").eq("id", booking.merchant_id as string).single(),
    staffId ? supabaseAdmin.from("staff_members").select("*").eq("id", staffId).single() : Promise.resolve({ data: null as any }),
    supabaseAdmin.from("merchant_settings").select("settings").eq("merchant_id", booking.merchant_id as string).maybeSingle(),
  ]);

  if (!contact?.email) return { skipped: true, reason: "no_email" as const };
  if (!service || !merchant) throw new Error("Booking is missing related records");

  const { subject, html } = buildContent(data.type, {
    service, booking, contact, merchant, staff,
    starts: new Date(booking.starts_at),
    settings: (settings as any)?.settings ?? {},
    previous: data.previous_starts_at,
  });

  const fromEmail = merchant.email || "no-reply@capacitiq.co.za";
  const fromName = merchant.business_name || "Capacitiq";
  const form = new URLSearchParams();
  form.set("to", contact.email);
  form.set("from", `${fromName} <${fromEmail}>`);
  form.set("subject", subject);
  form.set("body", html);

  const resp = await fetch("https://api.mailbaby.net/mail/send", {
    method: "POST",
    headers: { "X-API-KEY": MAILBABY_API_KEY, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`MailBaby send failed (${resp.status}): ${text.slice(0, 240)}`);
  }
  await supabaseAdmin.from("booking_activity").insert({
    booking_id: booking.id,
    merchant_id: booking.merchant_id,
    activity_type: `email_${data.type}`,
    description: `Email sent: ${subject}`,
  });
  return { ok: true as const };
}
