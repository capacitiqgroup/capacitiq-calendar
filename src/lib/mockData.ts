import { addDays, addHours, addMinutes, startOfDay, subDays } from "date-fns";

export const SERVICE_COLORS = ["#0B4650","#1A6B78","#E6FF2B","#22C55E","#F59E0B","#EF4444","#0D5A68","#8A9BA8","#7B61FF","#FF6B6B","#06B6D4","#A855F7"];
export const MOCK_NOW = new Date(2026, 5, 6, 12, 0, 0, 0);

export const mockStaff = [
  { id: "s1", full_name: "Nomsa Dlamini", email: "nomsa@bellahair.co.za", phone: "+27 82 555 0100", role: "owner", color: "#E6FF2B", is_active: true, avatar_url: "" },
  { id: "s2", full_name: "Thandi Mokoena", email: "thandi@bellahair.co.za", phone: "+27 82 555 0101", role: "staff", color: "#22C55E", is_active: true, avatar_url: "" },
  { id: "s3", full_name: "Lerato Khumalo", email: "lerato@bellahair.co.za", phone: "+27 82 555 0102", role: "staff", color: "#F59E0B", is_active: true, avatar_url: "" },
  { id: "s4", full_name: "Sipho Ndlovu", email: "sipho@bellahair.co.za", phone: "+27 82 555 0103", role: "admin", color: "#06B6D4", is_active: false, avatar_url: "" },
];

export const mockServices = [
  { id: "sv1", name: "Haircut & Styling", description: "A classic cut and blow-dry for any hair type.", duration_minutes: 60, price: 350, is_free: false, requires_payment: false, deposit_type: "none", deposit_value: 0, color: "#0B4650", is_active: true, category: "Hair", max_attendees: 1, buffer_before: 0, buffer_after: 10, booking_link: "haircut-styling", staff_ids: ["s1","s2","s3"] },
  { id: "sv2", name: "Color & Highlights", description: "Full colour, balayage or highlights.", duration_minutes: 120, price: 950, is_free: false, requires_payment: true, deposit_type: "percentage", deposit_value: 25, color: "#E6FF2B", is_active: true, category: "Hair", max_attendees: 1, buffer_before: 5, buffer_after: 15, booking_link: "color-highlights", staff_ids: ["s1","s2"] },
  { id: "sv3", name: "Deep Conditioning Treatment", description: "Restorative treatment for damaged hair.", duration_minutes: 45, price: 250, is_free: false, requires_payment: false, deposit_type: "none", deposit_value: 0, color: "#1A6B78", is_active: true, category: "Treatments", max_attendees: 1, buffer_before: 0, buffer_after: 0, booking_link: "deep-conditioning", staff_ids: ["s2","s3"] },
  { id: "sv4", name: "Bridal Package", description: "Hair, trial and on-the-day styling.", duration_minutes: 180, price: 2500, is_free: false, requires_payment: true, deposit_type: "fixed", deposit_value: 500, color: "#F59E0B", is_active: true, category: "Special Occasion", max_attendees: 1, buffer_before: 15, buffer_after: 15, booking_link: "bridal-package", staff_ids: ["s1"] },
  { id: "sv5", name: "Consultation", description: "Free 15-minute consultation.", duration_minutes: 15, price: 0, is_free: true, requires_payment: false, deposit_type: "none", deposit_value: 0, color: "#22C55E", is_active: true, category: "Consultations", max_attendees: 1, buffer_before: 0, buffer_after: 0, booking_link: "consultation", staff_ids: ["s1","s2","s3"] },
  { id: "sv6", name: "Group Workshop", description: "Hair-care workshop for groups.", duration_minutes: 90, price: 200, is_free: false, requires_payment: false, deposit_type: "none", deposit_value: 0, color: "#7B61FF", is_active: false, category: "Workshops", max_attendees: 8, buffer_before: 0, buffer_after: 30, booking_link: "group-workshop", staff_ids: ["s1"] },
];

export const mockContacts = [
  { id: "c1", full_name: "Aisha Patel", email: "aisha@example.com", phone: "+27 71 111 1001", total_bookings: 12, total_spent: 4200, no_show_count: 0, notes: "Prefers morning slots." },
  { id: "c2", full_name: "Brendon Smith", email: "brendon@example.com", phone: "+27 71 111 1002", total_bookings: 5, total_spent: 1750, no_show_count: 1, notes: "" },
  { id: "c3", full_name: "Chipo Moyo", email: "chipo@example.com", phone: "+27 71 111 1003", total_bookings: 8, total_spent: 3600, no_show_count: 2, notes: "Sensitive scalp." },
  { id: "c4", full_name: "Daniel van Wyk", email: "daniel@example.com", phone: "+27 71 111 1004", total_bookings: 3, total_spent: 950, no_show_count: 0, notes: "" },
  { id: "c5", full_name: "Esther Ngcobo", email: "esther@example.com", phone: "+27 71 111 1005", total_bookings: 21, total_spent: 8400, no_show_count: 0, notes: "VIP client." },
  { id: "c6", full_name: "Farai Chikomba", email: "farai@example.com", phone: "+27 71 111 1006", total_bookings: 2, total_spent: 600, no_show_count: 0, notes: "" },
  { id: "c7", full_name: "Gugu Mahlangu", email: "gugu@example.com", phone: "+27 71 111 1007", total_bookings: 7, total_spent: 2450, no_show_count: 3, notes: "Frequent no-show — confirm." },
];

type Status = "pending" | "confirmed" | "cancelled" | "completed" | "no_show" | "rescheduled";
type PayStatus = "unpaid" | "deposit_paid" | "paid" | "refunded" | "waived";

function makeRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function genBookings() {
  const rand = makeRand(42);
  const out: Array<{
    id: string; merchant_id: string; service_id: string; staff_member_id: string; contact_id: string;
    status: Status; start_time: Date; end_time: Date; price: number; amount_paid: number;
    payment_status: PayStatus; source: "manual"|"widget"|"link"|"import"; internal_notes: string; client_notes: string;
    created_at: Date;
  }> = [];
  // Fixed local reference date so SSR and client render identical mock data.
  const now = MOCK_NOW;
  const start = subDays(startOfDay(now), 14);
  let id = 1;
  for (let d = 0; d < 45; d++) {
    const day = addDays(start, d);
    const count = 2 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i++) {
      const sv = mockServices[Math.floor(rand() * 5)];
      const st = sv.staff_ids[Math.floor(rand() * sv.staff_ids.length)];
      const ct = mockContacts[Math.floor(rand() * mockContacts.length)];
      const hour = 8 + Math.floor(rand() * 9);
      const startT = addMinutes(addHours(day, hour), rand() > 0.5 ? 0 : 30);
      const endT = addMinutes(startT, sv.duration_minutes);
      const isPast = endT < now;
      const statuses: Status[] = isPast
        ? (["completed","completed","completed","no_show","cancelled"] as Status[])
        : (["confirmed","confirmed","pending","confirmed"] as Status[]);
      const status = statuses[Math.floor(rand() * statuses.length)];
      const paid = status === "completed" ? sv.price : status === "confirmed" && sv.requires_payment ? sv.price * 0.25 : 0;
      out.push({
        id: `b${id++}`, merchant_id: "merchant-demo-1", service_id: sv.id, staff_member_id: st, contact_id: ct.id,
        status, start_time: startT, end_time: endT, price: sv.price, amount_paid: paid,
        payment_status: paid >= sv.price ? "paid" : paid > 0 ? "deposit_paid" : "unpaid",
        source: (["manual","widget","link","manual"] as const)[Math.floor(rand()*4)],
        internal_notes: "", client_notes: "", created_at: subDays(startT, 3),
      });
    }
  }
  return out;
}

export const mockBookings = genBookings();

export const getServiceById = (id: string) => mockServices.find(s => s.id === id);
export const getStaffById = (id: string) => mockStaff.find(s => s.id === id);
export const getContactById = (id: string) => mockContacts.find(c => c.id === id);
export const getBookingById = (id: string) => mockBookings.find(b => b.id === id);

export const mockAvailability = mockStaff.map(s => ({
  staff_id: s.id,
  rules: [
    { day: 1, start: "09:00", end: "17:00", enabled: true },
    { day: 2, start: "09:00", end: "17:00", enabled: true },
    { day: 3, start: "09:00", end: "17:00", enabled: true },
    { day: 4, start: "09:00", end: "19:00", enabled: true },
    { day: 5, start: "09:00", end: "19:00", enabled: true },
    { day: 6, start: "08:00", end: "14:00", enabled: true },
    { day: 0, start: "00:00", end: "00:00", enabled: false },
  ],
}));

export const STATUS_LABELS: Record<Status, string> = {
  pending: "Pending", confirmed: "Confirmed", cancelled: "Cancelled",
  completed: "Completed", no_show: "No-Show", rescheduled: "Rescheduled",
};

export const PAY_STATUS_LABELS: Record<PayStatus, string> = {
  unpaid: "Unpaid", deposit_paid: "Deposit Paid", paid: "Paid", refunded: "Refunded", waived: "Waived",
};
