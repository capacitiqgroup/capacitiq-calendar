import { cn } from "@/lib/utils";

type Status = "pending" | "confirmed" | "cancelled" | "completed" | "no_show" | "rescheduled";
type PayStatus = "unpaid" | "deposit_paid" | "paid" | "refunded" | "waived";

const STATUS: Record<Status, string> = {
  pending: "bg-[#F59E0B] text-[#060D0E]",
  confirmed: "bg-[#22C55E] text-white",
  cancelled: "bg-[#EF4444] text-white",
  completed: "bg-[#0B4650] text-white",
  no_show: "bg-[#8A9BA8] text-white",
  rescheduled: "bg-[#E6FF2B] text-[#0B4650]",
};
const PAY: Record<PayStatus, string> = {
  unpaid: "bg-[#F59E0B] text-[#060D0E]",
  deposit_paid: "bg-[#F59E0B]/70 text-[#060D0E]",
  paid: "bg-[#22C55E] text-white",
  refunded: "bg-[#8A9BA8] text-white",
  waived: "bg-[#0B4650] text-white",
};
const LABEL: Record<Status | PayStatus, string> = {
  pending: "Pending", confirmed: "Confirmed", cancelled: "Cancelled", completed: "Completed", no_show: "No-Show", rescheduled: "Rescheduled",
  unpaid: "Unpaid", deposit_paid: "Deposit Paid", paid: "Paid", refunded: "Refunded", waived: "Waived",
};

export function StatusChip({ status, className }: { status: Status; className?: string }) {
  return <span className={cn("chip", STATUS[status], className)}>{LABEL[status]}</span>;
}
export function PayChip({ status, className }: { status: PayStatus; className?: string }) {
  return <span className={cn("chip", PAY[status], className)}>{LABEL[status]}</span>;
}
export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("chip bg-[#0B4650]/40 text-white", className)}>{children}</span>;
}
