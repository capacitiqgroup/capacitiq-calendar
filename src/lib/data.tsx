// Day 2 — Supabase-backed app data layer.
// Adapts DB column names to the shape Day 1 UI components expect.
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

/* ------------ Adapted row shapes (match Day 1 mockData) ------------ */

export type Merchant = {
  id: string;
  business_name: string;
  email: string;
  phone: string;
  logo_url: string;
  timezone: string;
  currency: string;
  booking_page_slug: string;
  booking_page_title: string;
  booking_page_description: string;
  booking_confirmation_message: string;
  cancellation_policy: string;
  brand_color: string;
  auto_confirm: boolean;
  min_advance_notice: number;
  max_advance_days: number;
};

export type StaffRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  color: string;
  is_active: boolean;
  is_bookable: boolean;
  avatar_url: string;
};

export type ServiceRow = {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price: number;
  is_free: boolean;
  requires_payment: boolean;
  deposit_type: "none" | "fixed" | "percentage";
  deposit_value: number;
  color: string;
  is_active: boolean;
  category: string;
  max_attendees: number;
  buffer_before: number;
  buffer_after: number;
  booking_link: string;
  staff_ids: string[];
  min_notice_minutes: number;
  max_advance_days: number;
};

export type ContactRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  total_bookings: number;
  total_spent: number;
  no_show_count: number;
  notes: string;
  is_blocked: boolean;
  created_at: Date;
};

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed" | "no_show" | "rescheduled";
export type PaymentStatus = "unpaid" | "deposit_paid" | "paid" | "refunded" | "waived";

export type BookingRow = {
  id: string;
  merchant_id: string;
  service_id: string;
  staff_member_id: string;
  contact_id: string;
  status: BookingStatus;
  start_time: Date;
  end_time: Date;
  price: number;
  amount_paid: number;
  payment_status: PaymentStatus;
  source: "manual" | "widget" | "link" | "import";
  internal_notes: string;
  client_notes: string;
  created_at: Date;
};

/* ------------ Adapters from DB rows -> UI rows ------------ */

const adaptMerchant = (r: any): Merchant => ({
  id: r.id,
  business_name: r.business_name ?? "",
  email: r.email ?? "",
  phone: r.phone ?? "",
  logo_url: r.logo_url ?? "",
  timezone: r.timezone ?? "Africa/Johannesburg",
  currency: r.currency ?? "ZAR",
  booking_page_slug: r.slug ?? "",
  booking_page_title: r.booking_page_title ?? r.business_name ?? "",
  booking_page_description: r.booking_page_description ?? "",
  booking_confirmation_message: r.booking_confirmation_message ?? "",
  cancellation_policy: r.cancellation_policy ?? "",
  brand_color: r.brand_color ?? "#0B4650",
  auto_confirm: r.auto_confirm ?? true,
  min_advance_notice: r.min_advance_notice_minutes ?? 60,
  max_advance_days: r.max_advance_days ?? 60,
});

const adaptStaff = (r: any): StaffRow => ({
  id: r.id,
  full_name: r.full_name ?? "",
  email: r.email ?? "",
  phone: r.phone ?? "",
  role: r.role ?? "staff",
  color: r.color ?? "#0B4650",
  is_active: r.is_active ?? true,
  is_bookable: r.is_bookable ?? true,
  avatar_url: r.avatar_url ?? "",
});

const adaptService = (r: any, staffIds: string[]): ServiceRow => {
  const price = (r.price_cents ?? 0) / 100;
  const deposit = (r.deposit_cents ?? 0) / 100;
  let depositType: ServiceRow["deposit_type"] = "none";
  let depositValue = 0;
  if (r.requires_deposit && deposit > 0) {
    depositType = "fixed";
    depositValue = deposit;
  }
  return {
    id: r.id,
    name: r.name ?? "",
    description: r.description ?? "",
    duration_minutes: r.duration_minutes ?? 30,
    price,
    is_free: price === 0,
    requires_payment: !!r.requires_deposit,
    deposit_type: depositType,
    deposit_value: depositValue,
    color: r.color ?? "#0B4650",
    is_active: r.is_active ?? true,
    category: r.category ?? "",
    max_attendees: 1,
    buffer_before: r.buffer_before_minutes ?? 0,
    buffer_after: r.buffer_after_minutes ?? 0,
    booking_link: r.booking_link ?? "",
    staff_ids: staffIds,
    min_notice_minutes: r.min_notice_minutes ?? 60,
    max_advance_days: r.max_advance_days ?? 60,
  };
};

const adaptContact = (r: any): ContactRow => ({
  id: r.id,
  full_name: r.name ?? "",
  email: r.email ?? "",
  phone: r.phone ?? "",
  total_bookings: r.total_bookings ?? 0,
  total_spent: (r.total_spent_cents ?? 0) / 100,
  no_show_count: r.no_show_count ?? 0,
  notes: r.notes ?? "",
  is_blocked: r.is_blocked ?? false,
  created_at: r.created_at ? new Date(r.created_at) : new Date(0),
});

const adaptBooking = (r: any): BookingRow => ({
  id: r.id,
  merchant_id: r.merchant_id,
  service_id: r.service_id ?? "",
  staff_member_id: r.staff_id ?? "",
  contact_id: r.contact_id ?? "",
  status: (r.status ?? "confirmed") as BookingStatus,
  start_time: new Date(r.starts_at),
  end_time: new Date(r.ends_at),
  price: (r.price_cents ?? 0) / 100,
  amount_paid: (r.amount_paid_cents ?? 0) / 100,
  payment_status: (r.payment_status ?? "unpaid") as PaymentStatus,
  source: (r.source ?? "manual") as BookingRow["source"],
  internal_notes: r.internal_notes ?? "",
  client_notes: r.notes ?? "",
  created_at: new Date(r.created_at),
});

/* ------------ Query keys + fetchers ------------ */

const QK = {
  merchant: ["merchant"] as const,
  staff: (m: string) => ["staff", m] as const,
  services: (m: string) => ["services", m] as const,
  serviceStaff: (m: string) => ["service_staff", m] as const,
  contacts: (m: string) => ["contacts", m] as const,
  bookings: (m: string) => ["bookings", m] as const,
};

async function fetchMerchant(): Promise<Merchant | null> {
  // Scope to the signed-in user's merchant. Anyone (anon) can SELECT merchants
  // for the public /book/:slug page, so we MUST filter by owner here.
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;
  const { data, error } = await supabase
    .from("merchants")
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? adaptMerchant(data) : null;
}

async function fetchStaff(merchantId: string): Promise<StaffRow[]> {
  const { data, error } = await supabase.from("staff_members").select("*").eq("merchant_id", merchantId).order("created_at");
  if (error) throw error;
  return (data ?? []).map(adaptStaff);
}

async function fetchServices(merchantId: string): Promise<{ services: ServiceRow[]; serviceStaff: Array<{ service_id: string; staff_id: string }> }> {
  const [{ data: svcRows, error: sErr }, { data: ssRows, error: ssErr }] = await Promise.all([
    supabase.from("services").select("*").eq("merchant_id", merchantId).order("created_at"),
    supabase.from("service_staff").select("service_id, staff_id"),
  ]);
  if (sErr) throw sErr;
  if (ssErr) throw ssErr;
  const staffByService = new Map<string, string[]>();
  for (const row of ssRows ?? []) {
    const arr = staffByService.get(row.service_id) ?? [];
    arr.push(row.staff_id);
    staffByService.set(row.service_id, arr);
  }
  return {
    services: (svcRows ?? []).map((r) => adaptService(r, staffByService.get(r.id) ?? [])),
    serviceStaff: ssRows ?? [],
  };
}

async function fetchContacts(merchantId: string): Promise<ContactRow[]> {
  const { data, error } = await supabase.from("contacts").select("*").eq("merchant_id", merchantId).order("name");
  if (error) throw error;
  return (data ?? []).map(adaptContact);
}

async function fetchBookings(merchantId: string): Promise<BookingRow[]> {
  const { data, error } = await supabase.from("bookings").select("*").eq("merchant_id", merchantId).order("starts_at", { ascending: false }).limit(1000);
  if (error) throw error;
  return (data ?? []).map(adaptBooking);
}

/* ------------ Context ------------ */

type AppData = {
  merchantId: string | null;
  merchant: Merchant | null;
  staff: StaffRow[];
  services: ServiceRow[];
  serviceStaff: Array<{ service_id: string; staff_id: string }>;
  contacts: ContactRow[];
  bookings: BookingRow[];
  isLoading: boolean;
  isError: boolean;
  getServiceById: (id: string) => ServiceRow | undefined;
  getStaffById: (id: string) => StaffRow | undefined;
  getContactById: (id: string) => ContactRow | undefined;
  getBookingById: (id: string) => BookingRow | undefined;
  refetchAll: () => void;
};

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const merchantQ = useQuery({ queryKey: QK.merchant, queryFn: fetchMerchant, staleTime: 60_000 });
  const merchantId = merchantQ.data?.id ?? null;

  const staffQ = useQuery({ queryKey: QK.staff(merchantId ?? ""), queryFn: () => fetchStaff(merchantId!), enabled: !!merchantId, staleTime: 30_000 });
  const servicesQ = useQuery({ queryKey: QK.services(merchantId ?? ""), queryFn: () => fetchServices(merchantId!), enabled: !!merchantId, staleTime: 30_000 });
  const contactsQ = useQuery({ queryKey: QK.contacts(merchantId ?? ""), queryFn: () => fetchContacts(merchantId!), enabled: !!merchantId, staleTime: 30_000 });
  const bookingsQ = useQuery({ queryKey: QK.bookings(merchantId ?? ""), queryFn: () => fetchBookings(merchantId!), enabled: !!merchantId, staleTime: 15_000 });

  const value = useMemo<AppData>(() => {
    const services = servicesQ.data?.services ?? [];
    const serviceStaff = servicesQ.data?.serviceStaff ?? [];
    const staff = staffQ.data ?? [];
    const contacts = contactsQ.data ?? [];
    const bookings = bookingsQ.data ?? [];
    const svcMap = new Map(services.map((s) => [s.id, s]));
    const staffMap = new Map(staff.map((s) => [s.id, s]));
    const ctMap = new Map(contacts.map((c) => [c.id, c]));
    const bkMap = new Map(bookings.map((b) => [b.id, b]));
    return {
      merchantId,
      merchant: merchantQ.data ?? null,
      staff,
      services,
      serviceStaff,
      contacts,
      bookings,
      isLoading: merchantQ.isLoading || staffQ.isLoading || servicesQ.isLoading || contactsQ.isLoading || bookingsQ.isLoading,
      isError: !!(merchantQ.error || staffQ.error || servicesQ.error || contactsQ.error || bookingsQ.error),
      getServiceById: (id) => svcMap.get(id),
      getStaffById: (id) => staffMap.get(id),
      getContactById: (id) => ctMap.get(id),
      getBookingById: (id) => bkMap.get(id),
      refetchAll: () => {
        qc.invalidateQueries({ queryKey: QK.merchant });
        if (merchantId) {
          qc.invalidateQueries({ queryKey: QK.staff(merchantId) });
          qc.invalidateQueries({ queryKey: QK.services(merchantId) });
          qc.invalidateQueries({ queryKey: QK.serviceStaff(merchantId) });
          qc.invalidateQueries({ queryKey: QK.contacts(merchantId) });
          qc.invalidateQueries({ queryKey: QK.bookings(merchantId) });
        }
      },
    };
  }, [merchantId, merchantQ.data, merchantQ.isLoading, merchantQ.error, staffQ.data, staffQ.isLoading, staffQ.error, servicesQ.data, servicesQ.isLoading, servicesQ.error, contactsQ.data, contactsQ.isLoading, contactsQ.error, bookingsQ.data, bookingsQ.isLoading, bookingsQ.error, qc]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    // Safe fallback for SSR / outside-provider use: return empty arrays.
    return {
      merchantId: null,
      merchant: null,
      staff: [],
      services: [],
      serviceStaff: [],
      contacts: [],
      bookings: [],
      isLoading: true,
      isError: false,
      getServiceById: () => undefined,
      getStaffById: () => undefined,
      getContactById: () => undefined,
      getBookingById: () => undefined,
      refetchAll: () => {},
    };
  }
  return ctx;
}

// Convenience accessors (legacy names matching Day 1 mock helpers).
export function useMerchant() { return useAppData().merchant; }
export function useBookings() { return useAppData().bookings; }
export function useServices() { return useAppData().services; }
export function useStaff() { return useAppData().staff; }
export function useContacts() { return useAppData().contacts; }

export const QUERY_KEYS = QK;

export function invalidateAll(qc: QueryClient, merchantId: string | null) {
  qc.invalidateQueries({ queryKey: QK.merchant });
  if (merchantId) {
    qc.invalidateQueries({ queryKey: QK.staff(merchantId) });
    qc.invalidateQueries({ queryKey: QK.services(merchantId) });
    qc.invalidateQueries({ queryKey: QK.contacts(merchantId) });
    qc.invalidateQueries({ queryKey: QK.bookings(merchantId) });
  }
}
