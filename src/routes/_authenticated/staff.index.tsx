import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useAppData } from "@/lib/data";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Chip } from "@/components/ui-x/StatusChip";
import { Plus } from "lucide-react";
import { useMemo } from "react";

export const Route = createFileRoute("/_authenticated/staff/")({ component: StaffList });

function StaffList() {
  const { staff, bookings, isLoading } = useAppData();

  const bookingsThisMonth = useMemo(() => {
    const month = new Date(); month.setDate(1); month.setHours(0,0,0,0);
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (b.start_time >= month) map.set(b.staff_member_id, (map.get(b.staff_member_id) ?? 0) + 1);
    }
    return map;
  }, [bookings]);

  return (
    <AppShell title="Staff" topRight={<Link to="/staff/new"><NeoButton><Plus size={14}/> Add staff</NeoButton></Link>}>
      {staff.length === 0 && isLoading ? (
        <div className="rounded-2xl neu-raised p-10 text-center text-[#8A9BA8]">Loading staff…</div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staff.map(s => {
          const count = bookingsThisMonth.get(s.id) ?? 0;
          return (
            <Link key={s.id} to="/staff/$id" params={{ id: s.id }} className="rounded-2xl neu-raised p-4 hover:shadow-[10px_10px_20px_#020708,-10px_-10px_20px_#101E20] block">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full flex items-center justify-center font-display text-white" style={{ background: s.color+"40", border: `2px solid ${s.color}` }}>
                  {s.full_name.split(" ").map(p=>p[0]).join("").slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-white truncate">{s.full_name}</div>
                  <div className="text-xs text-[#8A9BA8] truncate">{s.email}</div>
                </div>
                <Chip className={s.is_active ? "bg-[#22C55E] text-white" : "bg-[#8A9BA8] text-white"}>{s.is_active ? "Active" : "Off"}</Chip>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#8A9BA8]">
                <div>Role: <span className="text-white capitalize">{s.role}</span></div>
                <div>Bookings (mo): <span className="text-[#E6FF2B] font-display">{count}</span></div>
              </div>
            </Link>
          );
        })}
      </div>
      )}
    </AppShell>
  );
}
