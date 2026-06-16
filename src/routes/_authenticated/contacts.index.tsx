import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useAppData } from "@/lib/data";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { NeoInput } from "@/components/ui-x/NeoInput";
import { EmptyState } from "@/components/ui-x/EmptyState";
import { Plus, Search, UserCircle } from "lucide-react";
import { formatZAR } from "@/lib/session";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/_authenticated/contacts/")({ component: ContactsList });

function ContactsList() {
  const [q, setQ] = useState("");
  const { contacts, bookings, isLoading } = useAppData();

  // Live-aggregate from bookings so totals reflect current data.
  const liveStats = useMemo(() => {
    const map = new Map<string, { count: number; spent: number; noShow: number; last: Date | null }>();
    for (const b of bookings) {
      const cur = map.get(b.contact_id) ?? { count: 0, spent: 0, noShow: 0, last: null as Date | null };
      cur.count += 1;
      cur.spent += b.amount_paid;
      if (b.status === "no_show") cur.noShow += 1;
      if (!cur.last || b.start_time > cur.last) cur.last = b.start_time;
      map.set(b.contact_id, cur);
    }
    return map;
  }, [bookings]);

  const rows = contacts.filter(c => (c.full_name + c.email).toLowerCase().includes(q.toLowerCase()));

  return (
    <AppShell title="Contacts" topRight={<Link to="/contacts/new"><NeoButton><Plus size={14}/> Add</NeoButton></Link>}>
      <div className="space-y-4">
        <div className="rounded-2xl neu-raised p-4 flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A9BA8]" strokeWidth={1.5}/>
            <NeoInput value={q} onChange={e=>setQ(e.target.value)} placeholder="Search contacts…" className="pl-9"/>
          </div>
          <NeoButton variant="secondary">Export CSV</NeoButton>
        </div>
        {rows.length === 0 ? (
          isLoading
            ? <div className="rounded-2xl neu-raised p-10 text-center text-[#8A9BA8]">Loading contacts…</div>
            : <EmptyState icon={UserCircle} title="No contacts yet" description="Contacts are created when clients make bookings. You can also add them manually." ctaLabel="Add Contact"/>
        ) : (
          <div className="rounded-2xl neu-raised overflow-hidden">
            <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-3 text-[11px] uppercase text-[#8A9BA8] border-b border-[#1A6B78]/30 font-display">
              <div className="col-span-3">Name</div>
              <div className="col-span-3">Contact</div>
              <div className="col-span-1 text-right">Bookings</div>
              <div className="col-span-2 text-right">No-shows</div>
              <div className="col-span-2 text-right">Spent</div>
              <div className="col-span-1"></div>
            </div>
            <div className="divide-y divide-[#1A6B78]/20">
              {rows.map(c => {
                const live = liveStats.get(c.id);
                const totalBookings = live?.count ?? c.total_bookings;
                const spent = live?.spent ?? c.total_spent;
                const noShow = live?.noShow ?? c.no_show_count;
                return (
                  <Link key={c.id} to="/contacts/$id" params={{id:c.id}} className="grid grid-cols-12 gap-2 px-4 py-3 items-center hover:bg-[#0B4650]/20">
                    <div className="col-span-3 flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-[#0B4650] flex items-center justify-center text-xs text-white">{c.full_name.split(" ").map(p=>p[0]).join("").slice(0,2)}</div>
                      <div className="text-sm text-white truncate">{c.full_name}</div>
                    </div>
                    <div className="col-span-3 text-xs text-[#8A9BA8] truncate">{c.email}<br/>{c.phone}</div>
                    <div className="col-span-1 text-right text-white">{totalBookings}</div>
                    <div className={"col-span-2 text-right " + (noShow >= 2 ? "text-[#EF4444]" : "text-[#8A9BA8]")}>{noShow}</div>
                    <div className="col-span-2 text-right text-[#E6FF2B] font-display">{formatZAR(spent)}</div>
                    <div className="col-span-1"></div>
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
