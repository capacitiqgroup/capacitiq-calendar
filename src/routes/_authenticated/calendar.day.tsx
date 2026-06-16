import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCalState } from "./calendar";
import { useAppData } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/calendar/day")({
  component: DayView,
});

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7am-9pm
function pad2(n: number) { return String(n).padStart(2, "0"); }
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function DayView() {
  const cal = useCalState();
  const navigate = useNavigate();
  const { bookings, staff, getServiceById, getContactById } = useAppData();
  const date = cal.selectedDate;
  const activeStaff = staff.filter(s => s.is_active);
  const dayBookings = bookings.filter(b => sameDay(b.start_time, date));

  return (
    <div className="rounded-2xl neu-raised p-4">
      <div className="text-sm text-[#8A9BA8] mb-3">{dayBookings.length} bookings · multi-staff view</div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[700px]" style={{ gridTemplateColumns: `70px repeat(${Math.max(1, activeStaff.length)}, minmax(160px, 1fr))` }}>
          <div />
          {activeStaff.map(s => (
            <div key={s.id} className="text-center pb-3 border-b border-[#1A6B78]/30">
              <div className="h-9 w-9 mx-auto rounded-full flex items-center justify-center font-display text-sm text-white" style={{ background: s.color + "40", border: `2px solid ${s.color}` }}>
                {s.full_name.split(" ").map(p => p[0]).join("").slice(0, 2)}
              </div>
              <div className="text-xs text-white mt-1 truncate">{s.full_name}</div>
            </div>
          ))}
          <div>
            {HOURS.map(h => <div key={h} className="h-[60px] text-[10px] text-[#8A9BA8] pr-2 text-right pt-1">{pad2(h)}:00</div>)}
          </div>
          {activeStaff.map(s => {
            const items = dayBookings.filter(b => b.staff_member_id === s.id);
            return (
              <div key={s.id} className={"relative border-l border-[#1A6B78]/20 " + (items.length === 0 ? "opacity-50" : "")}>
                {HOURS.map(h => (
                  <div key={h} onClick={() => navigate({ to: "/bookings/new" })} className="h-[60px] border-b border-[#1A6B78]/10 hover:bg-[#0B4650]/15 cursor-pointer" />
                ))}
                {items.map(b => {
                  const sv = getServiceById(b.service_id);
                  const ct = getContactById(b.contact_id);
                  if (!sv) return null;
                  const top = (b.start_time.getHours() - 7) * 60 + b.start_time.getMinutes();
                  const height = Math.max(30, Math.round((+b.end_time - +b.start_time) / 60000));
                  return (
                    <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} className="absolute left-1 right-1 rounded-md p-2 text-xs text-white overflow-hidden shadow-md" style={{ top, height, background: sv.color + "DD", borderLeft: `4px solid ${sv.color}` }}>
                      <div className="font-semibold truncate">{pad2(b.start_time.getHours())}:{pad2(b.start_time.getMinutes())} {sv.name}</div>
                      <div className="truncate opacity-90">{ct?.full_name ?? ""}</div>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
