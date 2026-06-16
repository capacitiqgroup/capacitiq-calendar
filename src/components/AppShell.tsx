import { Link, useRouterState } from "@tanstack/react-router";
import { BarChart3, BookOpen, Briefcase, CalendarDays, CalendarPlus, Clock, Globe, Menu, Plus, Settings, UserCircle, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { session } from "@/lib/session";
import { useAppData } from "@/lib/data";
import { NeoButton } from "./ui-x/NeoButton";
import { cn } from "@/lib/utils";

const NAV = [
  {
    section: "Schedule",
    items: [
      { to: "/calendar", label: "Calendar", icon: CalendarDays },
      { to: "/bookings", label: "Bookings", icon: BookOpen, badgeKey: "pending" as const },
      { to: "/bookings/new", label: "New Booking", icon: CalendarPlus },
    ],
  },
  {
    section: "Manage",
    items: [
      { to: "/services", label: "Services", icon: Briefcase },
      { to: "/staff", label: "Staff", icon: Users },
      { to: "/availability", label: "Availability", icon: Clock },
      { to: "/contacts", label: "Contacts", icon: UserCircle },
    ],
  },
  {
    section: "Grow",
    items: [
      { to: "/booking-page", label: "Booking Page", icon: Globe },
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    section: "Account",
    items: [{ to: "/settings", label: "Settings", icon: Settings }],
  },
] as const;

const MOBILE_NAV = [
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/bookings", label: "Bookings", icon: BookOpen },
  { to: "/bookings/new", label: "New", icon: Plus },
  { to: "/contacts", label: "Contacts", icon: UserCircle },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = useRouterState({ select: s => s.location.pathname });
  const { bookings } = useAppData();
  const pendingCount = bookings.filter(b => b.status === "pending").length;
  return (
    <aside className={cn("hidden md:flex flex-col h-screen sticky top-0 transition-all duration-200", collapsed ? "w-16" : "w-[260px]", "bg-[#060D0E] neu-raised-sm rounded-none border-r border-[#1A6B78]/30")}>
      <div className="px-4 py-5 flex items-center gap-3">
        {!collapsed ? (
          <Link to="/calendar" className="font-display text-lg">
            <span className="text-white">capacitiq</span><span className="text-[#E6FF2B]"> calendar</span>
          </Link>
        ) : <span className="font-display text-[#E6FF2B] text-lg">cc</span>}
        <button onClick={onToggle} className="ml-auto text-[#8A9BA8] hover:text-[#E6FF2B]" aria-label="Toggle sidebar">
          {collapsed ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}
        </button>
      </div>
      {!collapsed && (
        <div className="px-4 py-3 mx-3 mb-2 rounded-xl neu-inset flex items-center gap-3">
          <div className="relative">
            <div className="h-9 w-9 rounded-full bg-[#0B4650] flex items-center justify-center text-white font-display text-sm">
              {session.staff.full_name.split(" ").map(p=>p[0]).slice(0,2).join("")}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#22C55E] ring-2 ring-[#060D0E]" />
          </div>
          <div className="min-w-0">
            <div className="text-sm text-white truncate">{session.staff.full_name}</div>
            <div className="text-[11px] text-[#8A9BA8] capitalize">{session.staff.role}</div>
          </div>
        </div>
      )}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        {NAV.map(group => (
          <div key={group.section}>
            {!collapsed && <div className="px-3 mb-1 text-[10px] uppercase tracking-wider text-[#8A9BA8] font-display">{group.section}</div>}
            <ul className="space-y-1">
              {group.items.map(item => {
                const Icon = item.icon;
                const active = pathname === item.to || (item.to !== "/calendar" && pathname.startsWith(item.to)) || (item.to === "/calendar" && pathname.startsWith("/calendar"));
                const badge = "badgeKey" in item && item.badgeKey === "pending" ? pendingCount : undefined;
                return (
                  <li key={item.to}>
                    <Link to={item.to} className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition relative",
                      active ? "bg-[#0B4650] text-white border-l-2 border-[#E6FF2B]" : "text-[#D6D6D6] hover:bg-[#0B4650]/40 hover:text-white"
                    )}>
                      <Icon size={18} strokeWidth={1.5} />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!collapsed && badge ? <span className="text-[10px] bg-[#E6FF2B] text-[#0B4650] rounded-full px-2 py-0.5 font-bold">{badge}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {!collapsed && (
        <a href="https://www.capacitiq.co.za/calendar" target="_blank" rel="noopener noreferrer" className="p-4 text-[11px] text-[#8A9BA8] border-t border-[#1A6B78]/30 hover:text-white block">
          Part of <span className="text-[#E6FF2B]">Capacitiq Group</span>
        </a>
      )}
    </aside>
  );
}

function BottomNav() {
  const pathname = useRouterState({ select: s => s.location.pathname });
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#060D0E] neu-raised-sm border-t border-[#1A6B78]/30 grid grid-cols-5">
      {MOBILE_NAV.map(it => {
        const Icon = it.icon;
        const active = pathname === it.to || (it.to !== "/calendar" && pathname.startsWith(it.to));
        return (
          <Link key={it.to} to={it.to} className={cn("flex flex-col items-center justify-center py-2.5 text-[10px]", active ? "text-[#E6FF2B]" : "text-[#8A9BA8]")}>
            <Icon size={20} strokeWidth={1.5} />
            <span className="mt-0.5">{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function TopBar({ title, right, center }: { title?: string; right?: ReactNode; center?: ReactNode }) {
  return (
    <header className="h-16 px-4 md:px-6 flex items-center gap-3 sticky top-0 z-20 bg-[#060D0E]/95 backdrop-blur border-b border-[#1A6B78]/30">
      <button className="md:hidden text-[#8A9BA8]" aria-label="Menu"><Menu size={22}/></button>
      <h1 className="font-display text-white text-base md:text-lg truncate">{title}</h1>
      <div className="flex-1 flex items-center justify-center">{center}</div>
      <div className="flex items-center gap-2">
        {right}
        <SignOutButton />
      </div>
    </header>
  );
}

function SignOutButton() {
  return (
    <button
      onClick={async () => {
        const { supabase } = await import("@/integrations/supabase/client");
        await supabase.auth.signOut();
        window.location.href = "/auth";
      }}
      className="text-xs text-[#8A9BA8] hover:text-white px-2 py-1 rounded-md border border-[#1A6B78]/30"
    >
      Sign out
    </button>
  );
}

export function AppShell({ children, title, topRight, topCenter }: { children: ReactNode; title?: string; topRight?: ReactNode; topCenter?: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="min-h-screen bg-[#060D0E] text-white flex">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar title={title} right={topRight} center={topCenter} />
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}

export function NewBookingButton() {
  return (
    <Link to="/bookings/new">
      <NeoButton><Plus size={16}/> New Booking</NeoButton>
    </Link>
  );
}
