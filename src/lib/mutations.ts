// Day 2 — Phase B mutations.
// Centralised create/update/delete handlers for every entity wired this phase.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { QUERY_KEYS, useAppData } from "@/lib/data";
import { sendBookingEmail } from "@/lib/emails.functions";

// Fire-and-forget email — never throw to the caller.
function fireEmail(input: { booking_id: string; type: "confirmation"|"reminder_24h"|"reminder_2h"|"cancellation"|"reschedule"; previous_starts_at?: string }) {
  void sendBookingEmail({ data: input }).catch((e) => console.warn("[email]", input.type, e?.message ?? e));
}

function useInvalidate() {
  const qc = useQueryClient();
  const { merchantId } = useAppData();
  return () => {
    if (!merchantId) return;
    qc.invalidateQueries({ queryKey: QUERY_KEYS.staff(merchantId) });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.services(merchantId) });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.contacts(merchantId) });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.bookings(merchantId) });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.merchant });
  };
}

function err(e: any, fallback = "Something went wrong") {
  toast.error(e?.message ?? fallback);
}

/* ---------------- Contacts ---------------- */

export function useSaveContact() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: { id?: string; name: string; email?: string; phone?: string; notes?: string; is_blocked?: boolean }) => {
      if (!merchantId) throw new Error("No merchant");
      const payload: any = {
        merchant_id: merchantId,
        name: input.name,
        email: input.email || null,
        phone: input.phone || null,
        notes: input.notes ?? null,
        is_blocked: input.is_blocked ?? false,
      };
      if (input.id) {
        const { data, error } = await supabase.from("contacts").update(payload).eq("id", input.id).select().single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase.from("contacts").insert(payload).select().single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => { inv(); toast.success("Contact saved"); },
    onError: (e) => err(e, "Could not save contact"),
  });
}

export function useDeleteContact() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { inv(); toast.success("Contact deleted"); },
    onError: (e) => err(e, "Could not delete contact"),
  });
}

/* ---------------- Staff ---------------- */

export function useSaveStaff() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: {
      id?: string; full_name: string; email?: string; phone?: string;
      role?: string; color?: string; is_active?: boolean; is_bookable?: boolean;
      weeklyRules?: Array<{ day: number; enabled: boolean; start: string; end: string }>;
    }) => {
      if (!merchantId) throw new Error("No merchant");
      const payload: any = {
        merchant_id: merchantId,
        full_name: input.full_name,
        email: input.email || null,
        phone: input.phone || null,
        role: input.role ?? "staff",
        color: input.color ?? "#0B4650",
        is_active: input.is_active ?? true,
        is_bookable: input.is_bookable ?? true,
      };
      let staffId = input.id;
      if (staffId) {
        const { error } = await supabase.from("staff_members").update(payload).eq("id", staffId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("staff_members").insert(payload).select().single();
        if (error) throw error;
        staffId = data.id;
      }
      // Replace availability rules
      if (input.weeklyRules && staffId) {
        await supabase.from("availability_rules").delete().eq("staff_id", staffId);
        const rows = input.weeklyRules.filter(r => r.enabled).map(r => ({
          merchant_id: merchantId, staff_id: staffId!, day_of_week: r.day, start_time: r.start + ":00", end_time: r.end + ":00", is_active: true,
        }));
        if (rows.length) {
          const { error } = await supabase.from("availability_rules").insert(rows);
          if (error) throw error;
        }
      }
      return { id: staffId };
    },
    onSuccess: () => { inv(); toast.success("Staff saved"); },
    onError: (e) => err(e, "Could not save staff"),
  });
}

export function useDeleteStaff() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("staff_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { inv(); toast.success("Staff deleted"); },
    onError: (e) => err(e, "Could not delete staff"),
  });
}

/* ---------------- Business-wide availability defaults ---------------- */

export function useSaveMerchantDefaults() {
  const { merchantId } = useAppData();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rules: Array<{ day: number; enabled: boolean; start: string; end: string }>) => {
      if (!merchantId) throw new Error("No merchant");
      // Replace all 7 rows for this merchant.
      const tbl = supabase.from("merchant_availability_defaults" as any);
      await tbl.delete().eq("merchant_id", merchantId);
      const rows = rules.map(r => ({
        merchant_id: merchantId,
        day_of_week: r.day,
        start_time: r.start + ":00",
        end_time: r.end + ":00",
        is_active: r.enabled,
      }));
      const { error } = await supabase.from("merchant_availability_defaults" as any).insert(rows as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant_availability_defaults"] });
      toast.success("Business defaults saved");
    },
    onError: (e) => err(e, "Could not save defaults"),
  });
}

/* ---------------- Services ---------------- */

function randomLink() { return Math.random().toString(36).slice(2, 10); }

export function useSaveService() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: {
      id?: string; name: string; description?: string; category?: string;
      duration_minutes: number; price: number; is_free?: boolean;
      requires_deposit?: boolean; deposit_value?: number;
      color?: string; is_active?: boolean;
      buffer_before?: number; buffer_after?: number;
      staff_ids?: string[];
      booking_link?: string;
    }) => {
      if (!merchantId) throw new Error("No merchant");
      const payload: any = {
        merchant_id: merchantId,
        name: input.name,
        description: input.description ?? null,
        category: input.category ?? null,
        duration_minutes: input.duration_minutes,
        price_cents: Math.round((input.is_free ? 0 : input.price) * 100),
        requires_deposit: !!input.requires_deposit,
        deposit_cents: Math.round((input.deposit_value ?? 0) * 100),
        color: input.color ?? "#0B4650",
        is_active: input.is_active ?? true,
        buffer_before_minutes: input.buffer_before ?? 0,
        buffer_after_minutes: input.buffer_after ?? 0,
        booking_link: input.booking_link || randomLink(),
      };
      let serviceId = input.id;
      if (serviceId) {
        const { error } = await supabase.from("services").update(payload).eq("id", serviceId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("services").insert(payload).select().single();
        if (error) throw error;
        serviceId = data.id;
      }
      // Replace service_staff
      if (input.staff_ids && serviceId) {
        await supabase.from("service_staff").delete().eq("service_id", serviceId);
        const rows = input.staff_ids.map(staff_id => ({ service_id: serviceId!, staff_id }));
        if (rows.length) {
          const { error } = await supabase.from("service_staff").insert(rows);
          if (error) throw error;
        }
      }
      return { id: serviceId };
    },
    onSuccess: () => { inv(); toast.success("Service saved"); },
    onError: (e) => err(e, "Could not save service"),
  });
}

export function useDeleteService() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { inv(); toast.success("Service deleted"); },
    onError: (e) => err(e, "Could not delete service"),
  });
}

/* ---------------- Bookings ---------------- */

export type CreateBookingInput = {
  service_id: string;
  staff_id: string;
  contact_id?: string;
  newContact?: { name: string; email?: string; phone?: string };
  starts_at: Date;
  ends_at: Date;
  price: number;
  status?: "pending" | "confirmed";
  source?: "manual" | "widget" | "link" | "import";
  notes?: string;
  internal_notes?: string;
};

export function useCreateBooking() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: CreateBookingInput) => {
      if (!merchantId) throw new Error("No merchant");
      let contactId = input.contact_id;
      if (!contactId && input.newContact?.name) {
        const { data, error } = await supabase.from("contacts").insert({
          merchant_id: merchantId,
          name: input.newContact.name,
          email: input.newContact.email || null,
          phone: input.newContact.phone || null,
        }).select().single();
        if (error) throw error;
        contactId = data.id;
      }
      const { data: bk, error } = await supabase.from("bookings").insert({
        merchant_id: merchantId,
        service_id: input.service_id,
        staff_id: input.staff_id,
        contact_id: contactId,
        starts_at: input.starts_at.toISOString(),
        ends_at: input.ends_at.toISOString(),
        status: input.status ?? "confirmed",
        source: input.source ?? "manual",
        price_cents: Math.round(input.price * 100),
        notes: input.notes ?? null,
        internal_notes: input.internal_notes ?? null,
      }).select().single();
      if (error) throw error;
      await supabase.from("booking_activity").insert({
        merchant_id: merchantId, booking_id: bk.id, activity_type: "created", description: "Booking created",
      });
      fireEmail({ booking_id: bk.id, type: "confirmation" });
      return bk;
    },
    onSuccess: () => { inv(); toast.success("Booking created"); },
    onError: (e) => err(e, "Could not create booking"),
  });
}

export function useUpdateBookingStatus() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: { id: string; status: "pending"|"confirmed"|"cancelled"|"completed"|"no_show"|"rescheduled"; reason?: string }) => {
      const patch: any = { status: input.status };
      if (input.status === "cancelled") {
        patch.cancelled_at = new Date().toISOString();
        patch.cancellation_reason = input.reason ?? null;
      }
      const { error } = await supabase.from("bookings").update(patch).eq("id", input.id);
      if (error) throw error;
      if (merchantId) {
      if (merchantId) {
        await supabase.from("booking_activity").insert({
          merchant_id: merchantId, booking_id: input.id, activity_type: "status_changed",
          description: `Status set to ${input.status}${input.reason ? ` — ${input.reason}` : ""}`,
        });
      }
      if (input.status === "cancelled") fireEmail({ booking_id: input.id, type: "cancellation" });
      }
    },
    onSuccess: (_d, v) => { inv(); toast.success(`Marked as ${v.status.replace("_", " ")}`); },
    onError: (e) => err(e, "Could not update booking"),
  });
}

export function useRescheduleBooking() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: { id: string; starts_at: Date; ends_at: Date; staff_id?: string }) => {
      const { data: prev } = await supabase.from("bookings").select("starts_at").eq("id", input.id).single();
      const patch: any = { starts_at: input.starts_at.toISOString(), ends_at: input.ends_at.toISOString(), status: "rescheduled" };
      if (input.staff_id) patch.staff_id = input.staff_id;
      const { error } = await supabase.from("bookings").update(patch).eq("id", input.id);
      if (error) throw error;
      if (merchantId) {
        await supabase.from("booking_activity").insert({
          merchant_id: merchantId, booking_id: input.id, activity_type: "rescheduled",
          description: `Rescheduled to ${input.starts_at.toLocaleString()}`,
        });
      }
      fireEmail({ booking_id: input.id, type: "reschedule", previous_starts_at: prev?.starts_at ?? undefined });
    },
    onSuccess: () => { inv(); toast.success("Booking rescheduled"); },
    onError: (e) => err(e, "Could not reschedule"),
  });
}

export function useUpdateBookingNotes() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: { id: string; internal_notes: string }) => {
      const { error } = await supabase.from("bookings").update({ internal_notes: input.internal_notes }).eq("id", input.id);
      if (error) throw error;
      if (merchantId) {
        await supabase.from("booking_activity").insert({
          merchant_id: merchantId, booking_id: input.id, activity_type: "note_added", description: "Internal note updated",
        });
      }
    },
    onSuccess: () => { inv(); toast.success("Note saved"); },
    onError: (e) => err(e, "Could not save note"),
  });
}

export function useRecordPayment() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: { booking_id: string; amount: number; method: string; reference?: string; notes?: string; bookingPrice: number; bookingPaid: number }) => {
      if (!merchantId) throw new Error("No merchant");
      const { error: pErr } = await supabase.from("booking_payments").insert({
        merchant_id: merchantId,
        booking_id: input.booking_id,
        amount_cents: Math.round(input.amount * 100),
        payment_method: input.method,
        reference: input.reference ?? null,
        notes: input.notes ?? null,
      });
      if (pErr) throw pErr;
      const newPaid = input.bookingPaid + input.amount;
      const pay_status = newPaid >= input.bookingPrice ? "paid" : newPaid > 0 ? "deposit_paid" : "unpaid";
      const { error: bErr } = await supabase.from("bookings").update({
        amount_paid_cents: Math.round(newPaid * 100), payment_status: pay_status,
      }).eq("id", input.booking_id);
      if (bErr) throw bErr;
      await supabase.from("booking_activity").insert({
        merchant_id: merchantId, booking_id: input.booking_id, activity_type: "payment_recorded",
        description: `Payment of ${input.amount.toFixed(2)} recorded (${input.method})`,
      });
    },
    onSuccess: () => { inv(); toast.success("Payment recorded"); },
    onError: (e) => err(e, "Could not record payment"),
  });
}

/* ---------------- Merchant ---------------- */

export function useSaveMerchant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; patch: Record<string, any> }) => {
      const { error } = await supabase.from("merchants").update(input.patch as any).eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEYS.merchant }); toast.success("Saved"); },
    onError: (e) => err(e, "Could not save"),
  });
}

/* ---------------- Availability exceptions ---------------- */

export function useSaveAvailabilityException() {
  const { merchantId } = useAppData();
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (input: { staff_id: string | null; exception_date: string; exception_type: "unavailable"|"custom_hours"; start_time?: string; end_time?: string; reason?: string }) => {
      if (!merchantId) throw new Error("No merchant");
      const { error } = await supabase.from("availability_exceptions").insert({
        merchant_id: merchantId,
        staff_id: input.staff_id,
        exception_date: input.exception_date,
        exception_type: input.exception_type,
        start_time: input.start_time ?? null,
        end_time: input.end_time ?? null,
        reason: input.reason ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => { inv(); toast.success("Exception added"); },
    onError: (e) => err(e, "Could not add exception"),
  });
}

export function useDeleteAvailabilityException() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("availability_exceptions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { inv(); toast.success("Exception removed"); },
    onError: (e) => err(e, "Could not remove"),
  });
}

/* ---------------- Slot holds (public booking page) ---------------- */

export async function createSlotHold(args: { merchantId: string; serviceId: string; staffId: string; starts_at: Date; ends_at: Date; sessionToken: string; ttlMinutes?: number }) {
  const expires = new Date(Date.now() + (args.ttlMinutes ?? 10) * 60_000);
  const { data, error } = await supabase.from("slot_holds").insert({
    merchant_id: args.merchantId,
    service_id: args.serviceId,
    staff_id: args.staffId,
    starts_at: args.starts_at.toISOString(),
    ends_at: args.ends_at.toISOString(),
    session_token: args.sessionToken,
    expires_at: expires.toISOString(),
  }).select().single();
  if (error) throw error;
  return data;
}

export async function releaseSlotHold(id: string) {
  await supabase.from("slot_holds").delete().eq("id", id);
}
