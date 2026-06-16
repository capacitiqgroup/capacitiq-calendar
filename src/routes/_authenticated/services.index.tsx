import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useAppData } from "@/lib/data";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Chip } from "@/components/ui-x/StatusChip";
import { Briefcase, Copy, Edit, Plus, Trash2 } from "lucide-react";
import { formatZAR } from "@/lib/session";
import { EmptyState } from "@/components/ui-x/EmptyState";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/_authenticated/services/")({
  component: ServicesList,
});

function ServicesList() {
  const { services, bookings, merchant, isLoading } = useAppData();
  const [copied, setCopied] = useState<string | null>(null);

  const bookingsByService = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) map.set(b.service_id, (map.get(b.service_id) ?? 0) + 1);
    return map;
  }, [bookings]);

  const copyLink = async (slug: string) => {
    const url = `https://book.capacitiqsites.co.za/${slug}`;
    try { await navigator.clipboard.writeText(url); } catch {}
    setCopied(slug);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <AppShell title="Services" topRight={<Link to="/services/new"><NeoButton><Plus size={14}/> New Service</NeoButton></Link>}>
      {services.length === 0 ? (
        isLoading
          ? <div className="rounded-2xl neu-raised p-10 text-center text-[#8A9BA8]">Loading services…</div>
          : <EmptyState icon={Briefcase} title="No services yet" description="Create your first service so clients can start booking." ctaLabel="Create Service"/>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map(sv => (
            <div key={sv.id} className="rounded-2xl neu-raised overflow-hidden flex flex-col">
              <div className="h-2" style={{ background: sv.color }}/>
              <div className="p-4 flex-1">
                <div className="flex items-start justify-between">
                  <h3 className="font-display text-white">{sv.name}</h3>
                  {sv.category && <Chip>{sv.category}</Chip>}
                </div>
                <p className="text-xs text-[#8A9BA8] mt-1 line-clamp-2">{sv.description}</p>
                <div className="flex items-center gap-3 mt-3 text-xs text-[#D6D6D6]">
                  <span>{sv.duration_minutes} min</span>
                  <span className="text-[#E6FF2B] font-display ml-auto">{sv.is_free ? "Free" : formatZAR(sv.price)}</span>
                </div>
                <div className="flex items-center gap-2 mt-2 text-[11px] text-[#8A9BA8]">
                  <span>{sv.staff_ids.length} staff</span>
                  <span>· {bookingsByService.get(sv.id) ?? 0} bookings</span>
                  <span className={"ml-auto chip " + (sv.is_active ? "bg-[#22C55E] text-white" : "bg-[#8A9BA8] text-white")}>{sv.is_active ? "Active" : "Inactive"}</span>
                </div>
              </div>
              <div className="px-4 pb-4 flex gap-2">
                <Link to="/services/$id" params={{ id: sv.id }} className="flex-1"><NeoButton variant="secondary" className="w-full"><Edit size={12}/> Edit</NeoButton></Link>
                <button title={copied === sv.booking_link ? "Copied!" : "Copy booking link"} onClick={() => copyLink(sv.booking_link)} className="h-10 w-10 rounded-full neu-raised-sm flex items-center justify-center text-[#E6FF2B]"><Copy size={14} strokeWidth={1.5}/></button>
                <button title="Delete" className="h-10 w-10 rounded-full neu-raised-sm flex items-center justify-center text-[#EF4444]"><Trash2 size={14} strokeWidth={1.5}/></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
