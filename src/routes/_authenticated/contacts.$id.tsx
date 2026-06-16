import { createFileRoute, Link, useParams, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Field, NeoTextarea } from "@/components/ui-x/NeoInput";
import { StatusChip } from "@/components/ui-x/StatusChip";
import { format } from "date-fns";
import { formatZAR } from "@/lib/session";
import { useEffect, useState } from "react";
import { useAppData } from "@/lib/data";
import { useSaveContact, useDeleteContact } from "@/lib/mutations";

export const Route = createFileRoute("/_authenticated/contacts/$id")({ component: ContactDetail });

function ContactDetail() {
  const { id } = useParams({ from: "/contacts/$id" });
  const navigate = useNavigate();
  const { getContactById, bookings, getServiceById, isLoading } = useAppData();
  const c = getContactById(id);
  const save = useSaveContact();
  const del = useDeleteContact();
  const [blocked, setBlocked] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (c) { setBlocked(c.is_blocked); setNotes(c.notes); }
  }, [c?.id, c?.is_blocked, c?.notes]);

  if (!c) return <AppShell title="Contact"><NeoCard>{isLoading ? "Loading…" : "Not found."}</NeoCard></AppShell>;

  const history = bookings.filter(b => b.contact_id === c.id).sort((a,b)=>+b.start_time-+a.start_time);

  const saveAll = () => save.mutate({ id: c.id, name: c.full_name, email: c.email, phone: c.phone, notes, is_blocked: blocked });
  const onDelete = async () => {
    if (!confirm("Delete this contact?")) return;
    await del.mutateAsync(c.id);
    navigate({ to: "/contacts" });
  };

  return (
    <AppShell title={c.full_name} topRight={
      <div className="flex gap-2">
        <NeoButton variant="danger" onClick={onDelete}>Delete</NeoButton>
        <NeoButton onClick={saveAll}>Save</NeoButton>
      </div>
    }>
      <div className="max-w-5xl mx-auto space-y-5">
        <NeoCard>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-[#0B4650] flex items-center justify-center font-display text-white text-xl">{c.full_name.split(" ").map(p=>p[0]).join("").slice(0,2)}</div>
            <div className="flex-1">
              <div className="font-display text-white text-xl">{c.full_name}{blocked && <span className="chip bg-[#EF4444] text-white ml-2">Blocked</span>}</div>
              <div className="text-sm text-[#8A9BA8]">{c.email} · {c.phone}</div>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#D6D6D6]">
              <input type="checkbox" checked={blocked} onChange={e=>setBlocked(e.target.checked)} className="accent-[#EF4444]"/> Block contact
            </label>
          </div>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label="Total bookings" value={c.total_bookings}/>
            <Stat label="Total spent" value={formatZAR(c.total_spent)}/>
            <Stat label="No-shows" value={c.no_show_count} bad={c.no_show_count>=2}/>
            <Stat label="Completion" value={`${Math.max(0, 100 - c.no_show_count*15)}%`}/>
          </div>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Booking history</h3>
          <div className="divide-y divide-[#1A6B78]/30">
            {history.length === 0 && <div className="text-sm text-[#8A9BA8]">No bookings yet.</div>}
            {history.map(b => {
              const sv = getServiceById(b.service_id);
              return (
                <Link key={b.id} to="/bookings/$id" params={{id:b.id}} className="grid grid-cols-4 py-2 hover:bg-[#0B4650]/20">
                  <div className="text-sm text-white">{format(b.start_time,"d MMM yyyy HH:mm")}</div>
                  <div className="text-sm text-white truncate">{sv?.name ?? "—"}</div>
                  <div><StatusChip status={b.status as any}/></div>
                  <div className="text-right text-[#E6FF2B] font-display">{formatZAR(b.price)}</div>
                </Link>
              );
            })}
          </div>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Notes</h3>
          <Field><NeoTextarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add a note about this contact…"/></Field>
          <div className="mt-2 text-right"><NeoButton onClick={saveAll}>Save notes</NeoButton></div>
        </NeoCard>
      </div>
    </AppShell>
  );
}

function Stat({ label, value, bad }: { label: string; value: any; bad?: boolean }) {
  return (
    <div className="neu-inset rounded-xl p-3 text-center">
      <div className={"text-xl font-display " + (bad ? "text-[#EF4444]" : "text-[#E6FF2B]")}>{value}</div>
      <div className="text-xs text-[#8A9BA8]">{label}</div>
    </div>
  );
}
