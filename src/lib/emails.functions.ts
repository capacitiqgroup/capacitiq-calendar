// Authenticated wrapper exposing sendBookingEmailInternal over RPC.
// Requires a signed-in merchant owner whose merchant owns the booking.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const InputSchema = z.object({
  booking_id: z.string().uuid(),
  type: z.enum(["confirmation", "reminder_24h", "reminder_2h", "cancellation", "reschedule"]),
  previous_starts_at: z.string().datetime().optional(),
});

export const sendBookingEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data, context }) => {
    // Ownership check via authenticated client + RLS.
    const { data: booking, error } = await context.supabase
      .from("bookings")
      .select("id, merchant_id")
      .eq("id", data.booking_id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!booking) throw new Error("Booking not found or not owned by caller");

    const { sendBookingEmailInternal } = await import("./emails-internal.server");
    return sendBookingEmailInternal(data);
  });
