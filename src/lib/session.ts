// Placeholder session — replaced with real auth in later phase.
export const session = {
  merchant: {
    id: "merchant-demo-1",
    business_name: "Bella Hair Studio",
    email: "hello@bellahair.co.za",
    phone: "+27 82 555 0100",
    logo_url: "",
    timezone: "Africa/Johannesburg",
    currency: "ZAR",
    booking_page_slug: "bella-hair",
    booking_page_title: "Book with Bella Hair Studio",
    booking_page_description: "Choose a service, pick a time, and we'll see you soon.",
    booking_confirmation_message: "Your booking is confirmed. We look forward to seeing you.",
    cancellation_policy: "Free cancellation up to 24 hours before your appointment.",
    require_payment: false,
    buffer_between_bookings: 0,
    min_advance_notice: 60,
    max_advance_days: 60,
    allow_cancellation: true,
    cancellation_notice_hours: 24,
    cancellation_fee_type: "none" as const,
    cancellation_fee_value: 0,
    allow_rescheduling: true,
    send_reminders: true,
    reminder_hours_before: [24, 2],
  },
  staff: {
    id: "staff-demo-1",
    full_name: "Nomsa Dlamini",
    email: "nomsa@bellahair.co.za",
    role: "owner" as const,
    avatar_url: "",
    color: "#E6FF2B",
    is_active: true,
  },
};

export const formatZAR = (n: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(n || 0);
