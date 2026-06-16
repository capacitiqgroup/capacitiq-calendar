import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({ component: SettingsLayout });

const TABS = [
  { to: "/settings/general", label: "General" },
  { to: "/settings/payment", label: "Payment" },
  { to: "/settings/notifications", label: "Notifications" },
  { to: "/settings/cancellation", label: "Cancellation" },
  { to: "/settings/widget", label: "Widget" },
];

function SettingsLayout() {
  const pathname = useRouterState({ select: s => s.location.pathname });
  return (
    <AppShell title="Settings">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="rounded-2xl neu-raised p-2 flex flex-wrap gap-1">
          {TABS.map(t => (
            <Link key={t.to} to={t.to} className={cn("px-4 py-2 rounded-full text-sm", pathname === t.to ? "bg-[#E6FF2B] text-[#0B4650] font-bold" : "text-[#8A9BA8] hover:text-white")}>{t.label}</Link>
          ))}
        </div>
        <Outlet/>
      </div>
    </AppShell>
  );
}
