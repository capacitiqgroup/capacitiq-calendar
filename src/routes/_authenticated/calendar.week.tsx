import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCalState } from "./calendar";
import { useAppData } from "@/lib/data";
import { useEffect, useMemo, useRef } from "react";

export const Route = createFileRoute("/_authenticated/calendar/week")({
  component: WeekView,
});

const HOURS = Array.from({ length: 24 }, (_, i) => i);
function pad2(n: number) { return String(n).padStart(2, "0"); }
function ymd(d: Date) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function WeekView() {
  const cal = useCalState();
  const navigate = useNavigate();
  const { bookings, getServiceById, getContactById } = useAppData();

  // Monday-start week containing selectedDate.
  const days = useMemo(() => {
    const d = new Date(cal.selectedDate);
    const dow = d.getDay() === 0 ? 7 : d.getDay();
    const monday = new Date(d);
    monday.setDate(d.getDate() - (dow - 1));
    return Array.from({ length: 7 }, (_, i) => {
      const x = new Date(monday);
      x.setDate(monday.getDate() + i);
      return x;
    });
  }, [cal.selectedDate]);

  const containerRef = useRef<HTMLDivElement>(null);
  const now = new Date();

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.scrollTop = now.getHours() * 60 - 120;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bookingsByDay = useMemo(() => {
    const m = new Map<string, typeof bookings>();
    for (const d of days) m.set(ymd(d), []);
    for (const b of bookings) {
      const k = ymd(b.start_time);
      if (m.has(k)) m.get(k)!.push(b);
    }
    return m;
  }, [days, bookings]);

  const nowOffset = now.getHours() * 60 + now.getMinutes();

  return (
    <div className="rounded-2xl neu-raised p-3 overflow-hidden">
      <div className="grid grid-cols-[60px_repeat(7,1fr)]">
        <div />
        {days.map(d => (
          <div key={+d} className="text-center pb-2 border-b border-[#1A6B78]/30">
            <div className="text-[10px] uppercase text-[#8A9BA8]">{d.toLocaleString("en-ZA", { weekday: "short" })}</div>
            <div className={"font-display text-lg " + (sameDay(d, now) ? "text-[#E6FF2B]" : "text-white")}>{d.getDate()}</div>
          </div>
        ))}
      </div>
      <div ref={containerRef} className="grid grid-cols-[60px_repeat(7,1fr)] max-h-[70vh] overflow-y-auto relative">
        <div>
          {HOURS.map(h => <div key={h} className="h-[60px] text-[10px] text-[#8A9BA8] pr-2 text-right pt-1">{pad2(h)}:00</div>)}
        </div>
        {days.map(d => {
          const items = bookingsByDay.get(ymd(d)) ?? [];
          const showNow = sameDay(d, now);
          return (
            <div key={+d} className="relative border-l border-[#1A6B78]/20">
              {HOURS.map(h => (
                <div
                  key={h}
                  onClick={() => navigate({ to: "/bookings/new" })}
                  className="h-[60px] border-b border-[#1A6B78]/10 hover:bg-[#0B4650]/15 cursor-pointer"
                />
              ))}
              {items.map(b => {
                const sv = getServiceById(b.service_id);
                const ct = getContactById(b.contact_id);
                if (!sv) return null;
                const top = b.start_time.getHours() * 60 + b.start_time.getMinutes();
                const height = Math.max(30, Math.round((+b.end_time - +b.start_time) / 60000));
                return (
                  <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} className="absolute left-1 right-1 rounded-md p-1.5 text-[10px] text-white overflow-hidden shadow-md" style={{ top, height, background: sv.color + "DD", borderLeft: `3px solid ${sv.color}` }}>
                    <div className="font-semibold truncate">{sv.name}</div>
                    <div className="truncate opacity-90">{ct?.full_name ?? ""}</div>
                  </Link>
                );
              })}
              {showNow && (
                <div className="absolute left-0 right-0 h-[2px] bg-[#E6FF2B] z-10 pointer-events-none" style={{ top: nowOffset }}>
                  <div className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-[#E6FF2B]" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
