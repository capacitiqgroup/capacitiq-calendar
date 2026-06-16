import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Field, NeoInput, NeoTextarea } from "@/components/ui-x/NeoInput";
import { SERVICE_COLORS } from "@/lib/mockData";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/data";
import { useSaveService, useDeleteService } from "@/lib/mutations";
import { useNavigate } from "@tanstack/react-router";
import type { ServiceRow } from "@/lib/data";

export function ServiceForm({ service }: { service?: ServiceRow }) {
  const navigate = useNavigate();
  const { staff } = useAppData();
  const save = useSaveService();
  const del = useDeleteService();

  const [name, setName] = useState(service?.name ?? "");
  const [category, setCategory] = useState(service?.category ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [color, setColor] = useState(service?.color ?? SERVICE_COLORS[0]);
  const [duration, setDuration] = useState(service?.duration_minutes ?? 60);
  const [price, setPrice] = useState(service?.price ?? 0);
  const [isFree, setIsFree] = useState(service?.is_free ?? false);
  const [requiresPayment, setRequiresPayment] = useState(service?.requires_payment ?? false);
  const [depositValue, setDepositValue] = useState(service?.deposit_value ?? 25);
  const [bufferBefore, setBufferBefore] = useState(service?.buffer_before ?? 0);
  const [bufferAfter, setBufferAfter] = useState(service?.buffer_after ?? 0);
  const [active, setActive] = useState(service?.is_active ?? true);
  const [staffIds, setStaffIds] = useState<string[]>(service?.staff_ids ?? []);

  const toggleStaff = (id: string) => setStaffIds(s => s.includes(id) ? s.filter(x=>x!==id) : [...s, id]);

  const onSave = async () => {
    if (!name.trim()) return;
    await save.mutateAsync({
      id: service?.id, name, category, description, color,
      duration_minutes: duration, price: Number(price), is_free: isFree,
      requires_deposit: requiresPayment, deposit_value: Number(depositValue),
      buffer_before: Number(bufferBefore), buffer_after: Number(bufferAfter),
      is_active: active, staff_ids: staffIds, booking_link: service?.booking_link,
    });
    navigate({ to: "/services" });
  };

  const onDelete = async () => {
    if (!service) return;
    if (!confirm("Delete this service?")) return;
    await del.mutateAsync(service.id);
    navigate({ to: "/services" });
  };

  return (
    <AppShell
      title={service ? `Edit · ${service.name}` : "New Service"}
      topRight={
        <div className="flex gap-2">
          {service && <NeoButton variant="danger" onClick={onDelete}>Delete</NeoButton>}
          <NeoButton onClick={onSave} disabled={save.isPending || !name.trim()}>{save.isPending ? "Saving…" : "Save"}</NeoButton>
        </div>
      }
    >
      <div className="max-w-4xl mx-auto space-y-5">
        <NeoCard>
          <h3 className="font-display text-white mb-3">Basic info</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Service name"><NeoInput value={name} onChange={e=>setName(e.target.value)}/></Field>
            <Field label="Category"><NeoInput value={category} onChange={e=>setCategory(e.target.value)} placeholder="e.g. Hair"/></Field>
          </div>
          <div className="mt-3"><Field label="Description"><NeoTextarea value={description} onChange={e=>setDescription(e.target.value)}/></Field></div>
          <div className="mt-3">
            <div className="text-[13px] text-[#8A9BA8] mb-2">Colour</div>
            <div className="flex flex-wrap gap-2">
              {SERVICE_COLORS.map(c => (
                <button key={c} onClick={()=>setColor(c)} style={{ background: c }} className={cn("h-8 w-8 rounded-full border-2", color === c ? "border-white" : "border-transparent")}/>
              ))}
            </div>
          </div>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Duration & pricing</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label={`Duration: ${duration} min`}>
              <input type="range" min={15} max={480} step={15} value={duration} onChange={e=>setDuration(+e.target.value)} className="accent-[#E6FF2B] w-full"/>
            </Field>
            <Field label="Price (ZAR)"><NeoInput type="number" value={price} onChange={e=>setPrice(+e.target.value)} disabled={isFree}/></Field>
          </div>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-[#D6D6D6]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={isFree} onChange={e=>setIsFree(e.target.checked)} className="accent-[#E6FF2B]"/> Free service</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={requiresPayment} onChange={e=>setRequiresPayment(e.target.checked)} className="accent-[#E6FF2B]"/> Require payment at booking</label>
          </div>
          {requiresPayment && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
              <Field label="Deposit (ZAR)"><NeoInput type="number" value={depositValue} onChange={e=>setDepositValue(+e.target.value)}/></Field>
            </div>
          )}
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Booking rules</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Buffer before (min)"><NeoInput type="number" value={bufferBefore} onChange={e=>setBufferBefore(+e.target.value)}/></Field>
            <Field label="Buffer after (min)"><NeoInput type="number" value={bufferAfter} onChange={e=>setBufferAfter(+e.target.value)}/></Field>
          </div>
          {service?.booking_link && (
            <div className="mt-3"><Field label="Booking link"><NeoInput readOnly value={`book.capacitiqsites.co.za/${service.booking_link}`}/></Field></div>
          )}
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Staff who offer this service</h3>
          <div className="flex flex-wrap gap-2">
            {staff.filter(s=>s.is_active).map(s => (
              <button key={s.id} onClick={()=>toggleStaff(s.id)} className={cn("chip", staffIds.includes(s.id) ? "bg-[#E6FF2B] text-[#0B4650]" : "bg-[#0B4650]/40 text-white")}>
                {s.full_name}
              </button>
            ))}
            {staff.length === 0 && <div className="text-xs text-[#8A9BA8]">No staff yet — add staff before assigning.</div>}
          </div>
        </NeoCard>

        <NeoCard>
          <label className="flex items-center justify-between">
            <div>
              <div className="font-display text-white">Active</div>
              <div className="text-xs text-[#8A9BA8]">Inactive services do not appear on the booking page.</div>
            </div>
            <input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} className="h-5 w-10 accent-[#E6FF2B]"/>
          </label>
        </NeoCard>
      </div>
    </AppShell>
  );
}
