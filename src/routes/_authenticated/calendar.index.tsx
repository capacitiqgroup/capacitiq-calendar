import { createFileRoute, Link } from "@tanstack/react-router";
import { useCalState } from "./calendar";
import { useAppData } from "@/lib/data";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar/")({
  component: MonthView,
});

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function pad2(n: number) { return String(n).padStart(2, "0"); }
function ymd(y: number, m: number, d: number) { return `${y}-${pad2(m + 1)}-${pad2(d)}`; }

type Cell = {
  date: Date;
  day: number;
  month: number;
  year: number;
  outside: boolean;
  key: string;
};

function MonthView() {
  const cal = useCalState();
  const { bookings, getServiceById, getContactById } = useAppData();
  const [popoverDay, setPopoverDay] = useState<Date | null>(null);
  const today = new Date();

  // Build 42 cells fresh from currentYear / currentMonth — no caching tricks.
  const cells = useMemo<Cell[]>(() => {
    const y = cal.year;
    const m = cal.month;
    const firstOfMonth = new Date(y, m, 1);
    const rawDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const mondayOffset = rawDow === 0 ? 6 : rawDow - 1; // shift to Monday-start
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const daysInPrev = new Date(y, m, 0).getDate();
    const out: Cell[] = [];
    for (let i = 0; i < 42; i++) {
      const dayIndex = i - mondayOffset; // 0-based offset into the current month
      if (dayIndex < 0) {
        const d = daysInPrev + dayIndex + 1; // 1..daysInPrev
        const py = m === 0 ? y - 1 : y;
        const pm = m === 0 ? 11 : m - 1;
        const dt = new Date(py, pm, d);
        out.push({ date: dt, day: d, month: pm, year: py, outside: true, key: ymd(py, pm, d) });
      } else if (dayIndex >= daysInMonth) {
        const d = dayIndex - daysInMonth + 1;
        const ny = m === 11 ? y + 1 : y;
        const nm = m === 11 ? 0 : m + 1;
        const dt = new Date(ny, nm, d);
        out.push({ date: dt, day: d, month: nm, year: ny, outside: true, key: ymd(ny, nm, d) });
      } else {
        const d = dayIndex + 1;
        const dt = new Date(y, m, d);
        out.push({ date: dt, day: d, month: m, year: y, outside: false, key: ymd(y, m, d) });
      }
    }
    return out;
  }, [cal.year, cal.month]);

  // Group bookings into a map keyed by yyyy-mm-dd.
  const bookingsByDay = useMemo(() => {
    const map = new Map<string, typeof bookings>();
    for (const b of bookings) {
      const d = b.start_time;
      const k = ymd(d.getFullYear(), d.getMonth(), d.getDate());
      const arr = map.get(k) ?? [];
      arr.push(b);
      map.set(k, arr);
    }
    return map;
  }, [bookings]);

  return (
    <div className="rounded-2xl neu-raised p-3 md:p-5">
      <div className="grid grid-cols-7 gap-2 mb-2">
        {DAY_LABELS.map(d => (
          <div key={d} className="text-[11px] uppercase tracking-wider text-[#8A9BA8] text-center font-display py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2">
        {cells.map((c) => {
          const list = (bookingsByDay.get(c.key) ?? []).slice().sort((a, b) => +a.start_time - +b.start_time);
          const isToday =
            today.getFullYear() === c.year &&
            today.getMonth() === c.month &&
            today.getDate() === c.day;
          return (
            <div key={c.key} className={cn("min-h-[110px] md:min-h-[130px] rounded-xl p-2 flex flex-col gap-1 neu-raised-sm", c.outside && "opacity-40")}>
              <div className="flex justify-end">
                <Link
                  to="/calendar/day"
                  onClick={() => cal.setSelectedDate(c.date)}
                  className={cn(
                    "text-xs font-display h-7 w-7 inline-flex items-center justify-center rounded-full",
                    isToday ? "bg-[#E6FF2B] text-[#0B4650]" : "text-white hover:bg-[#0B4650]/40"
                  )}
                >
                  {c.day}
                </Link>
              </div>
              <div className="flex flex-col gap-1 overflow-hidden">
                {list.slice(0, 3).map(b => {
                  const sv = getServiceById(b.service_id);
                  const ct = getContactById(b.contact_id);
                  if (!sv) return null;
                  const hh = pad2(b.start_time.getHours());
                  const mm = pad2(b.start_time.getMinutes());
                  return (
                    <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} className="rounded-md px-1.5 py-1 text-[10px] md:text-[11px] truncate text-white font-medium" style={{ background: sv.color + "40", borderLeft: `3px solid ${sv.color}` }}>
                      {hh}:{mm} · {sv.name.slice(0, 14)}{ct ? ` · ${ct.full_name.split(" ")[0]}` : ""}
                    </Link>
                  );
                })}
                {list.length > 3 && (
                  <button onClick={() => setPopoverDay(c.date)} className="text-[10px] text-[#E6FF2B] hover:underline text-left px-1">+{list.length - 3} more</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {popoverDay && (
        <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center p-4" onClick={() => setPopoverDay(null)}>
          <div className="bg-[#060D0E] neu-raised-lg rounded-2xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h3 className="font-display text-lg text-white mb-3">{popoverDay.toLocaleString("en-ZA", { weekday: "long", day: "numeric", month: "long" })}</h3>
            <div className="space-y-2">
              {(bookingsByDay.get(ymd(popoverDay.getFullYear(), popoverDay.getMonth(), popoverDay.getDate())) ?? []).slice().sort((a, b) => +a.start_time - +b.start_time).map(b => {
                const sv = getServiceById(b.service_id);
                const ct = getContactById(b.contact_id);
                if (!sv) return null;
                const f = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
                return (
                  <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} onClick={() => setPopoverDay(null)} className="block rounded-xl p-3 neu-raised-sm hover:shadow-[10px_10px_20px_#020708,-10px_-10px_20px_#101E20]">
                    <div className="text-xs text-[#8A9BA8]">{f(b.start_time)} – {f(b.end_time)}</div>
                    <div className="text-sm text-white font-medium">{sv.name}</div>
                    <div className="text-xs text-[#8A9BA8]">{ct?.full_name ?? ""}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

