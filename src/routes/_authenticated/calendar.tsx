import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell, NewBookingButton } from "@/components/AppShell";
import { CalendarStateProvider, useCalendarState } from "@/lib/calendar-state";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  component: CalendarLayout,
});

const VIEWS = [
  { to: "/calendar", label: "Month", key: "month" },
  { to: "/calendar/week", label: "Week", key: "week" },
  { to: "/calendar/day", label: "Day", key: "day" },
  { to: "/calendar/agenda", label: "Agenda", key: "agenda" },
] as const;

export const useCalState = useCalendarState;

function CalendarLayout() {
  return (
    <CalendarStateProvider>
      <CalendarContent />
    </CalendarStateProvider>
  );
}

function CalendarContent() {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const view = VIEWS.find(v => v.to === pathname)?.key ?? "month";
  const cal = useCalState();

  const prev = () => {
    if (view === "month") {
      let m = cal.month - 1;
      let y = cal.year;
      if (m < 0) { m = 11; y -= 1; }
      cal.setMonth(y, m);
    } else if (view === "week") {
      const d = new Date(cal.selectedDate);
      d.setDate(d.getDate() - 7);
      cal.setSelectedDate(d);
    } else {
      const d = new Date(cal.selectedDate);
      d.setDate(d.getDate() - 1);
      cal.setSelectedDate(d);
    }
  };
  const next = () => {
    if (view === "month") {
      let m = cal.month + 1;
      let y = cal.year;
      if (m > 11) { m = 0; y += 1; }
      cal.setMonth(y, m);
    } else if (view === "week") {
      const d = new Date(cal.selectedDate);
      d.setDate(d.getDate() + 7);
      cal.setSelectedDate(d);
    } else {
      const d = new Date(cal.selectedDate);
      d.setDate(d.getDate() + 1);
      cal.setSelectedDate(d);
    }
  };

  // Label: computed fresh each render from state.
  let label = "";
  if (view === "month") {
    label = new Date(cal.year, cal.month, 1).toLocaleString("en-ZA", { month: "long", year: "numeric" });
  } else if (view === "week") {
    const d = new Date(cal.selectedDate);
    const dow = d.getDay() === 0 ? 7 : d.getDay();
    const monday = new Date(d); monday.setDate(d.getDate() - (dow - 1));
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    const fmt = (x: Date) => x.toLocaleString("en-ZA", { day: "numeric", month: "short" });
    label = `${fmt(monday)} – ${fmt(sunday)} ${sunday.getFullYear()}`;
  } else if (view === "day") {
    label = cal.selectedDate.toLocaleString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  } else {
    label = "Upcoming";
  }

  return (
    <AppShell
      title="Calendar"
      topCenter={
        <div className="flex items-center gap-2 md:gap-3">
          <button onClick={prev} className="h-9 w-9 rounded-full neu-raised-sm flex items-center justify-center text-[#E6FF2B] hover:shadow-[6px_6px_12px_#020708,-6px_-6px_12px_#101E20]" aria-label="Previous"><ChevronLeft size={18}/></button>
          <div className="px-3 md:px-4 py-1.5 rounded-full neu-inset text-xs md:text-sm font-medium text-white min-w-[160px] md:min-w-[220px] text-center">{label}</div>
          <button onClick={next} className="h-9 w-9 rounded-full neu-raised-sm flex items-center justify-center text-[#E6FF2B]" aria-label="Next"><ChevronRight size={18}/></button>
          <button onClick={cal.today} className="hidden sm:inline text-xs text-[#8A9BA8] hover:text-[#E6FF2B] ml-1">Today</button>
        </div>
      }
      topRight={
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center bg-[#060D0E] neu-inset rounded-full p-1">
            {VIEWS.map(v => (
              <Link key={v.key} to={v.to} className={cn("px-3 py-1.5 rounded-full text-xs font-medium", pathname === v.to ? "bg-[#E6FF2B] text-[#0B4650]" : "text-[#8A9BA8] hover:text-white")}>
                {v.label}
              </Link>
            ))}
          </div>
          <NewBookingButton />
        </div>
      }
    >
      <Outlet />
    </AppShell>
  );
}

/* ---------- Back-compat exports (used by other routes that imported from Day 4) ---------- */
export function useCalDate(): [Date, (d: Date) => void] {
  const cal = useCalState();
  return [cal.selectedDate, (d: Date) => cal.setSelectedDate(d)];
}
