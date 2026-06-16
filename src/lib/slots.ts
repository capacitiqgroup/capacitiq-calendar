// Day 2 — Slot availability algorithm.
// Pure function (well, async + Supabase) that returns bookable time slots
// for a given merchant + service + optional staff + date.
import { supabase } from "@/integrations/supabase/client";
import { addMinutes, format, isAfter, isBefore, parseISO } from "date-fns";

export type AvailableSlot = {
  startTime: Date;
  endTime: Date;
  staffMemberId: string;
  staffName: string;
};

type Args = {
  merchantId: string;
  serviceId: string;
  staffMemberId?: string | null;
  targetDate: Date; // local date — we use the y/m/d portion only
};

function setTimeOnDate(date: Date, hhmmss: string): Date {
  const [h, m, s] = hhmmss.split(":").map(Number);
  const d = new Date(date);
  d.setHours(h ?? 0, m ?? 0, s ?? 0, 0);
  return d;
}

function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart < bEnd && bStart < aEnd;
}

export async function getAvailableSlots(args: Args): Promise<AvailableSlot[]> {
  const { merchantId, serviceId, staffMemberId, targetDate } = args;
  const dayOfWeek = targetDate.getDay();
  const dateISO = format(targetDate, "yyyy-MM-dd");

  // Step 1 — service
  const { data: service, error: svcErr } = await supabase
    .from("services")
    .select("id, duration_minutes, buffer_before_minutes, buffer_after_minutes, min_notice_minutes, max_advance_days, is_active")
    .eq("id", serviceId)
    .eq("merchant_id", merchantId)
    .maybeSingle();
  if (svcErr) throw svcErr;
  if (!service || service.is_active === false) return [];

  const duration = service.duration_minutes;
  const bufBefore = service.buffer_before_minutes ?? 0;
  const bufAfter = service.buffer_after_minutes ?? 0;
  const step = duration + bufBefore + bufAfter;

  // Step 2 — candidate staff
  let staffIds: string[] = [];
  if (staffMemberId) {
    staffIds = [staffMemberId];
  } else {
    const { data: ssRows, error: ssErr } = await supabase
      .from("service_staff")
      .select("staff_id")
      .eq("service_id", serviceId);
    if (ssErr) throw ssErr;
    staffIds = (ssRows ?? []).map((r: any) => r.staff_id);
  }
  if (staffIds.length === 0) return [];

  const { data: staffRows, error: stErr } = await supabase
    .from("staff_members")
    .select("id, full_name, is_active, is_bookable")
    .in("id", staffIds)
    .eq("merchant_id", merchantId);
  if (stErr) throw stErr;
  const usableStaff = (staffRows ?? []).filter((s: any) => s.is_active !== false && s.is_bookable !== false);
  if (usableStaff.length === 0) return [];

  // Merchant policy
  const { data: merchant } = await supabase
    .from("merchants")
    .select("min_advance_notice_minutes, max_advance_days")
    .eq("id", merchantId)
    .maybeSingle();
  const minNotice = merchant?.min_advance_notice_minutes ?? 60;
  const maxAdvanceDays = merchant?.max_advance_days ?? 60;

  // Step 7 (early): drop dates past the max-advance-days window
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const daysAhead = Math.floor((targetDate.getTime() - today.getTime()) / 86_400_000);
  if (daysAhead > maxAdvanceDays || daysAhead < 0) return [];

  // Step 3 — availability rules
  const usableIds = usableStaff.map((s: any) => s.id);
  const { data: rules } = await supabase
    .from("availability_rules")
    .select("staff_id, start_time, end_time")
    .in("staff_id", usableIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_active", true);

  // Step 4 — exceptions
  const { data: exceptions } = await supabase
    .from("availability_exceptions")
    .select("staff_id, exception_type, start_time, end_time")
    .in("staff_id", usableIds)
    .eq("exception_date", dateISO);

  const exceptionByStaff = new Map<string, { type: string; start?: string; end?: string }>();
  for (const e of (exceptions ?? []) as any[]) {
    if (!e.staff_id) continue;
    exceptionByStaff.set(e.staff_id as string, { type: e.exception_type, start: e.start_time ?? undefined, end: e.end_time ?? undefined });
  }

  // Existing bookings (pending or confirmed) on this date for these staff
  const dayStart = new Date(targetDate); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate); dayEnd.setHours(23, 59, 59, 999);
  const { data: bookings } = await supabase
    .from("bookings")
    .select("staff_id, starts_at, ends_at, status")
    .in("staff_id", usableIds)
    .in("status", ["pending", "confirmed"])
    .gte("starts_at", dayStart.toISOString())
    .lte("starts_at", dayEnd.toISOString());

  // Active slot holds
  const { data: holds } = await supabase
    .from("slot_holds")
    .select("staff_id, starts_at, ends_at, expires_at")
    .in("staff_id", usableIds)
    .gte("starts_at", dayStart.toISOString())
    .lte("starts_at", dayEnd.toISOString())
    .gt("expires_at", new Date().toISOString());

  const out: AvailableSlot[] = [];
  const noticeCutoff = new Date(Date.now() + minNotice * 60_000);

  for (const staff of usableStaff as any[]) {
    const exc = exceptionByStaff.get(staff.id);
    if (exc?.type === "unavailable") continue;

    // Determine windows for this staff on this day
    let windows: Array<{ start: Date; end: Date }> = [];
    if (exc?.type === "custom_hours" && exc.start && exc.end) {
      windows = [{ start: setTimeOnDate(targetDate, exc.start), end: setTimeOnDate(targetDate, exc.end) }];
    } else {
      windows = (rules ?? [])
        .filter((r: any) => r.staff_id === staff.id)
        .map((r: any) => ({ start: setTimeOnDate(targetDate, r.start_time), end: setTimeOnDate(targetDate, r.end_time) }));
    }
    if (windows.length === 0) continue;

    const staffBookings = (bookings ?? []).filter((b: any) => b.staff_id === staff.id).map((b: any) => ({
      start: new Date(new Date(b.starts_at).getTime() - bufBefore * 60_000),
      end: new Date(new Date(b.ends_at).getTime() + bufAfter * 60_000),
    }));
    const staffHolds = (holds ?? []).filter((h: any) => h.staff_id === staff.id).map((h: any) => ({
      start: new Date(h.starts_at),
      end: new Date(h.ends_at),
    }));

    for (const w of windows) {
      let cursor = new Date(w.start);
      while (true) {
        const slotStart = new Date(cursor.getTime() + bufBefore * 60_000);
        const slotEnd = addMinutes(slotStart, duration);
        const slotEndWithBuf = addMinutes(slotEnd, bufAfter);
        if (isAfter(slotEndWithBuf, w.end)) break;

        let blocked = false;
        if (isBefore(slotStart, noticeCutoff)) blocked = true;
        if (!blocked) {
          for (const bk of staffBookings) {
            if (rangesOverlap(slotStart, slotEnd, bk.start, bk.end)) { blocked = true; break; }
          }
        }
        if (!blocked) {
          for (const h of staffHolds) {
            if (rangesOverlap(slotStart, slotEnd, h.start, h.end)) { blocked = true; break; }
          }
        }
        if (!blocked) {
          out.push({ startTime: slotStart, endTime: slotEnd, staffMemberId: staff.id, staffName: staff.full_name });
        }
        cursor = addMinutes(cursor, step);
      }
    }
  }

  // Sort by time, then staff
  out.sort((a, b) => a.startTime.getTime() - b.startTime.getTime() || a.staffName.localeCompare(b.staffName));
  return out;
}

// Helper: which dates in [from, to] have at least one available slot.
// Used by the new-booking calendar to grey-out empty dates.
export async function getDaysWithAvailability(args: { merchantId: string; serviceId: string; staffMemberId?: string | null; from: Date; to: Date }): Promise<Set<string>> {
  const dates: Date[] = [];
  const cur = new Date(args.from); cur.setHours(0, 0, 0, 0);
  const end = new Date(args.to); end.setHours(0, 0, 0, 0);
  while (cur <= end) { dates.push(new Date(cur)); cur.setDate(cur.getDate() + 1); }
  const results = await Promise.all(
    dates.map(async (d) => {
      const slots = await getAvailableSlots({ merchantId: args.merchantId, serviceId: args.serviceId, staffMemberId: args.staffMemberId ?? null, targetDate: d });
      return slots.length > 0 ? format(d, "yyyy-MM-dd") : null;
    })
  );
  return new Set(results.filter(Boolean) as string[]);
}

export { parseISO };
