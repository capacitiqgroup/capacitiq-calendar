import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, NewBookingButton } from "@/components/AppShell";
import { useAppData } from "@/lib/data";
import { StatusChip, PayChip } from "@/components/ui-x/StatusChip";
import { EmptyState } from "@/components/ui-x/EmptyState";
import { NeoInput } from "@/components/ui-x/NeoInput";
import { format } from "date-fns";
import { CalendarX, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { formatZAR } from "@/lib/session";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/bookings/")({
  component: BookingsList,
});

const STATUS_FILTERS = ["all","pending","confirmed","completed","cancelled","no_show"] as const;

function BookingsList() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<typeof STATUS_FILTERS[number]>("all");
  const { bookings, getServiceById, getStaffById, getContactById, isLoading } = useAppData();

  const rows = useMemo(() => {
    return bookings
      .filter(b => status === "all" || b.status === status)
      .filter(b => {
        if (!q) return true;
        const c = getContactById(b.contact_id);
        const s = getServiceById(b.service_id);
        return ((c?.full_name ?? "") + " " + (c?.email ?? "") + " " + (s?.name ?? "")).toLowerCase().includes(q.toLowerCase());
      })
      .sort((a,b)=>+b.start_time - +a.start_time);
  }, [q, status, bookings, getContactById, getServiceById]);

  return (
    <AppShell title="Bookings" topRight={<NewBookingButton/>}>
      <div className="space-y-4">
        <div className="rounded-2xl neu-raised p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A9BA8]" strokeWidth={1.5}/>
            <NeoInput value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by client, email, service…" className="pl-9"/>
          </div>
          <div className="flex gap-2 flex-wrap">
            {STATUS_FILTERS.map(s => (
              <button key={s} onClick={()=>setStatus(s)} className={cn("chip", status===s ? "bg-[#E6FF2B] text-[#0B4650]" : "bg-[#0B4650]/40 text-white hover:bg-[#0B4650]")}>{s.replace("_"," ")}</button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          isLoading
            ? <div className="rounded-2xl neu-raised p-10 text-center text-[#8A9BA8]">Loading bookings…</div>
            : <EmptyState icon={CalendarX} title="No bookings yet" description="Create your first booking manually or share your booking link with clients." ctaLabel="New Booking" secondaryLabel="Share Booking Link"/>
        ) : (
          <div className="rounded-2xl neu-raised overflow-hidden">
            <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-3 text-[11px] uppercase text-[#8A9BA8] border-b border-[#1A6B78]/30 font-display">
              <div className="col-span-3">Client</div>
              <div className="col-span-2">Service</div>
              <div className="col-span-2">Staff</div>
              <div className="col-span-2">Date</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-1">Pay</div>
              <div className="col-span-1 text-right">Price</div>
            </div>
            <div className="divide-y divide-[#1A6B78]/20">
              {rows.slice(0,80).map(b => {
                const c = getContactById(b.contact_id);
                const sv = getServiceById(b.service_id);
                const st = getStaffById(b.staff_member_id);
                return (
                  <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} className="grid grid-cols-12 gap-2 px-4 py-3 items-center hover:bg-[#0B4650]/20">
                    <div className="col-span-3 flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-[#0B4650] flex items-center justify-center text-xs text-white">{(c?.full_name ?? "?").split(" ").map(p=>p[0]).join("").slice(0,2)}</div>
                      <div className="min-w-0">
                        <div className="text-sm text-white truncate">{c?.full_name ?? "—"}</div>
                        <div className="text-[11px] text-[#8A9BA8] truncate">{c?.email ?? ""}</div>
                      </div>
                    </div>
                    <div className="col-span-2 text-sm text-white truncate">{sv?.name ?? "—"}</div>
                    <div className="col-span-2 text-sm text-[#D6D6D6] truncate">{st?.full_name ?? "—"}</div>
                    <div className="col-span-2 text-sm text-[#D6D6D6]">{format(b.start_time,"d MMM, HH:mm")}</div>
                    <div className="col-span-1"><StatusChip status={b.status as any}/></div>
                    <div className="col-span-1"><PayChip status={b.payment_status as any}/></div>
                    <div className="col-span-1 text-right text-[#E6FF2B] font-display">{formatZAR(b.price)}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
