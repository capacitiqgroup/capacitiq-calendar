import { createFileRoute, Link } from "@tanstack/react-router";
import { useAppData } from "@/lib/data";
import { StatusChip, PayChip } from "@/components/ui-x/StatusChip";
import { format, isSameDay } from "date-fns";
import { useMemo, useState } from "react";
import { formatZAR } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/calendar/agenda")({
  component: AgendaView,
});

function AgendaView() {
  const [showPast, setShowPast] = useState(false);
  const { bookings, getServiceById, getContactById, getStaffById } = useAppData();
  const now = new Date();
  const groups = useMemo(() => {
    const filtered = bookings.filter(b => showPast || b.start_time >= now).sort((a,b) => +a.start_time - +b.start_time);
    const map = new Map<string, typeof bookings>();
    for (const b of filtered) {
      const k = format(b.start_time,"yyyy-MM-dd");
      const arr = map.get(k) ?? []; arr.push(b); map.set(k, arr);
    }
    return [...map.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPast, bookings]);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-sm text-[#8A9BA8]">{groups.reduce((n,[,a])=>n+a.length,0)} bookings</div>
        <label className="flex items-center gap-2 text-sm text-[#8A9BA8]">
          <input type="checkbox" checked={showPast} onChange={e=>setShowPast(e.target.checked)} className="accent-[#E6FF2B]"/>
          Show past
        </label>
      </div>
      {groups.map(([day, list]) => (
        <section key={day}>
          <h3 className="font-display text-white mb-2 px-1">{format(parseIsoDay(day),"EEEE, d MMMM yyyy")}{isSameDay(parseIsoDay(day), now) && <span className="ml-2 text-[#E6FF2B] text-xs">Today</span>}</h3>
          <div className="rounded-2xl neu-raised divide-y divide-[#1A6B78]/30 overflow-hidden">
            {list.map(b => {
              const sv = getServiceById(b.service_id);
              const c = getContactById(b.contact_id);
              const st = getStaffById(b.staff_member_id);
              if (!sv) return null;
              return (
                <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} className="grid grid-cols-12 gap-3 items-center px-4 py-3 hover:bg-[#0B4650]/20">
                  <div className="col-span-2 font-display text-white">{format(b.start_time,"HH:mm")}</div>
                  <div className="col-span-3 truncate">
                    <div className="text-white text-sm">{sv.name}</div>
                    <div className="text-xs text-[#8A9BA8]">{sv.duration_minutes} min</div>
                  </div>
                  <div className="col-span-3 truncate">
                    <div className="text-white text-sm">{c?.full_name ?? "—"}</div>
                    <div className="text-xs text-[#8A9BA8]">{st?.full_name ?? "—"}</div>
                  </div>
                  <div className="col-span-2"><StatusChip status={b.status as any}/></div>
                  <div className="col-span-1"><PayChip status={b.payment_status as any}/></div>
                  <div className="col-span-1 text-right text-[#E6FF2B] font-display text-sm">{formatZAR(b.price)}</div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function parseIsoDay(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12, 0, 0, 0);
}
