import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Field, NeoInput } from "@/components/ui-x/NeoInput";
import { SERVICE_COLORS } from "@/lib/mockData";
import { Link, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/data";
import type { StaffRow } from "@/lib/data";
import { useSaveStaff, useDeleteStaff } from "@/lib/mutations";
import { supabase } from "@/integrations/supabase/client";

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

export function StaffForm({ staff: staffMember }: { staff?: StaffRow }) {
  const navigate = useNavigate();
  const { services, bookings, getServiceById, getContactById } = useAppData();
  const save = useSaveStaff();
  const del = useDeleteStaff();

  const [fullName, setFullName] = useState(staffMember?.full_name ?? "");
  const [role, setRole] = useState(staffMember?.role ?? "staff");
  const [email, setEmail] = useState(staffMember?.email ?? "");
  const [phone, setPhone] = useState(staffMember?.phone ?? "");
  const [color, setColor] = useState(staffMember?.color ?? SERVICE_COLORS[0]);
  const [active, setActive] = useState(staffMember?.is_active ?? true);
  const [rules, setRules] = useState(
    Array.from({length:7}).map((_,i) => ({ day: i, enabled: i>=1 && i<=6, start: "09:00", end: "17:00" }))
  );

  // Load existing weekly rules for this staff
  useEffect(() => {
    if (!staffMember) return;
    supabase.from("availability_rules").select("*").eq("staff_id", staffMember.id).then(({ data }) => {
      if (!data || data.length === 0) return;
      setRules(prev => prev.map(r => {
        const found = data.find((x: any) => x.day_of_week === r.day);
        return found ? { day: r.day, enabled: true, start: String(found.start_time).slice(0,5), end: String(found.end_time).slice(0,5) } : { ...r, enabled: false };
      }));
    });
  }, [staffMember?.id]);

  const offered = services.filter(sv => staffMember && sv.staff_ids.includes(staffMember.id));
  const upcoming = staffMember ? bookings.filter(b => b.staff_member_id === staffMember.id && b.start_time > new Date()).slice(0,10) : [];

  const onSave = async () => {
    if (!fullName.trim()) return;
    await save.mutateAsync({
      id: staffMember?.id, full_name: fullName, role, email, phone, color, is_active: active, is_bookable: true,
      weeklyRules: rules,
    });
    navigate({ to: "/staff" });
  };

  const onDelete = async () => {
    if (!staffMember) return;
    if (!confirm("Delete this staff member?")) return;
    await del.mutateAsync(staffMember.id);
    navigate({ to: "/staff" });
  };

  return (
    <AppShell
      title={staffMember ? staffMember.full_name : "Add Staff Member"}
      topRight={
        <div className="flex gap-2">
          {staffMember && <NeoButton variant="danger" onClick={onDelete}>Delete</NeoButton>}
          <NeoButton onClick={onSave} disabled={save.isPending || !fullName.trim()}>{save.isPending ? "Saving…" : "Save"}</NeoButton>
        </div>
      }
    >
      <div className="max-w-5xl mx-auto space-y-5">
        <NeoCard>
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-full flex items-center justify-center font-display text-white text-2xl" style={{ background: color+"40", border: `3px solid ${color}` }}>
              {(fullName || "NN").split(" ").map(p=>p[0]).join("").slice(0,2)}
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Full name"><NeoInput value={fullName} onChange={e=>setFullName(e.target.value)}/></Field>
              <Field label="Role">
                <select value={role} onChange={e=>setRole(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-[#060D0E] border border-[#1A6B78] text-white neu-inset">
                  <option value="owner">Owner</option><option value="admin">Admin</option><option value="staff">Staff</option>
                </select>
              </Field>
              <Field label="Email"><NeoInput value={email} onChange={e=>setEmail(e.target.value)}/></Field>
              <Field label="Phone"><NeoInput value={phone} onChange={e=>setPhone(e.target.value)}/></Field>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-[13px] text-[#8A9BA8] mb-2">Calendar colour</div>
            <div className="flex flex-wrap gap-2">
              {SERVICE_COLORS.map(c => (
                <button key={c} onClick={()=>setColor(c)} style={{ background: c }} className={cn("h-8 w-8 rounded-full border-2", color === c ? "border-white" : "border-transparent")}/>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 mt-3 text-sm text-[#D6D6D6]">
            <input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} className="accent-[#E6FF2B]"/> Active
          </label>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Services offered</h3>
          <div className="flex flex-wrap gap-2">
            {offered.length === 0 && <div className="text-xs text-[#8A9BA8]">Assign this staff member from a service.</div>}
            {offered.map(sv => (
              <span key={sv.id} className="chip bg-[#0B4650]/40 text-white">{sv.name}</span>
            ))}
          </div>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Weekly availability</h3>
          <div className="space-y-2">
            {rules.map((r, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 flex items-center gap-2 text-sm text-white">
                  <input type="checkbox" checked={r.enabled} onChange={e=>setRules(rs => rs.map((x,j)=> j===i ? {...x, enabled:e.target.checked} : x))} className="accent-[#E6FF2B]"/>
                  {DAYS[r.day]}
                </label>
                <NeoInput type="time" value={r.start} onChange={e=>setRules(rs => rs.map((x,j)=>j===i ? {...x, start:e.target.value} : x))} disabled={!r.enabled} className="col-span-3"/>
                <NeoInput type="time" value={r.end} onChange={e=>setRules(rs => rs.map((x,j)=>j===i ? {...x, end:e.target.value} : x))} disabled={!r.enabled} className="col-span-3"/>
                <div className="col-span-3"/>
              </div>
            ))}
          </div>
        </NeoCard>

        {staffMember && (
          <NeoCard>
            <h3 className="font-display text-white mb-3">Upcoming bookings</h3>
            <div className="divide-y divide-[#1A6B78]/30">
              {upcoming.length === 0 && <div className="text-sm text-[#8A9BA8]">No upcoming bookings.</div>}
              {upcoming.map(b => {
                const sv = getServiceById(b.service_id);
                const c = getContactById(b.contact_id);
                return (
                  <Link key={b.id} to="/bookings/$id" params={{id:b.id}} className="grid grid-cols-3 py-2 hover:bg-[#0B4650]/20">
                    <div className="text-sm text-white">{format(b.start_time,"d MMM HH:mm")}</div>
                    <div className="text-sm text-white truncate">{sv?.name ?? "—"}</div>
                    <div className="text-sm text-[#8A9BA8] truncate">{c?.full_name ?? "—"}</div>
                  </Link>
                );
              })}
            </div>
          </NeoCard>
        )}
      </div>
    </AppShell>
  );
}
