import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { NeoInput, NeoTextarea, Field } from "@/components/ui-x/NeoInput";
import { addDays, addMonths, eachDayOfInterval, format, isBefore, isSameDay, startOfDay, startOfMonth, startOfWeek } from "date-fns";
import { Check, ChevronRight, Clock, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { formatZAR } from "@/lib/session";
import { useAppData } from "@/lib/data";
import { useCreateBooking } from "@/lib/mutations";
import { getAvailableSlots, type AvailableSlot } from "@/lib/slots";

export const Route = createFileRoute("/_authenticated/bookings/new")({ component: NewBooking });

const STEPS = ["Service","Staff","Date & Time","Client","Confirm"] as const;

function NewBooking() {
  const navigate = useNavigate();
  const { services, contacts, merchantId, getServiceById, getStaffById } = useAppData();
  const create = useCreateBooking();

  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [staffId, setStaffId] = useState<string | null>(null);
  const [date, setDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState<AvailableSlot | null>(null);
  const [contactQ, setContactQ] = useState("");
  const [contactId, setContactId] = useState<string | null>(null);
  const [newClient, setNewClient] = useState({ name: "", email: "", phone: "" });
  const [notes, setNotes] = useState("");

  const service = serviceId ? getServiceById(serviceId) ?? null : null;
  const staff = staffId && staffId !== "any" ? getStaffById(staffId) ?? null : null;
  const contact = contactId ? contacts.find(c=>c.id===contactId) ?? null : null;

  const canContinue = [
    !!serviceId,
    !!staffId || (service && service.staff_ids.length === 1),
    !!date && !!slot,
    !!contactId || !!newClient.name.trim(),
    true,
  ];

  const next = () => {
    if (step === 0 && service && service.staff_ids.length === 1) { setStaffId(service.staff_ids[0]); setStep(2); return; }
    setStep(s => Math.min(STEPS.length - 1, s + 1));
  };
  const prev = () => setStep(s => Math.max(0, s - 1));

  const confirm = async () => {
    if (!service || !slot) return;
    await create.mutateAsync({
      service_id: service.id,
      staff_id: slot.staffMemberId,
      contact_id: contactId ?? undefined,
      newContact: contactId ? undefined : { name: newClient.name, email: newClient.email, phone: newClient.phone },
      starts_at: slot.startTime,
      ends_at: slot.endTime,
      price: service.price,
      status: "confirmed",
      source: "manual",
      internal_notes: notes,
    });
    navigate({ to: "/bookings" });
  };

  return (
    <AppShell title="New Booking">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="rounded-2xl neu-raised p-4 flex items-center gap-2 overflow-x-auto">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-2 shrink-0">
              <div className={cn("h-8 w-8 rounded-full flex items-center justify-center text-xs font-display", i < step ? "bg-[#22C55E] text-white" : i === step ? "bg-[#E6FF2B] text-[#0B4650]" : "bg-[#0B4650] text-[#8A9BA8]")}>
                {i < step ? <Check size={14}/> : i + 1}
              </div>
              <span className={cn("text-xs hidden md:inline", i === step ? "text-white" : "text-[#8A9BA8]")}>{label}</span>
              {i < STEPS.length - 1 && <ChevronRight size={14} className="text-[#8A9BA8] hidden md:inline" strokeWidth={1.5}/>}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.filter(s=>s.is_active).map(sv => (
              <button key={sv.id} onClick={()=>setServiceId(sv.id)} className={cn("rounded-2xl neu-raised text-left p-0 overflow-hidden transition", serviceId === sv.id && "ring-2 ring-[#E6FF2B]")}>
                <div className="h-2" style={{ background: sv.color }}/>
                <div className="p-4">
                  <div className="font-display text-white">{sv.name}</div>
                  <div className="text-xs text-[#8A9BA8] mt-1 line-clamp-2">{sv.description}</div>
                  <div className="flex items-center gap-2 mt-3 text-xs text-[#D6D6D6]">
                    <Clock size={12} strokeWidth={1.5}/>{sv.duration_minutes} min
                    <span className="ml-auto text-[#E6FF2B] font-display">{sv.is_free ? "Free" : formatZAR(sv.price)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-xs text-[#8A9BA8]">
                    {sv.category && <span className="chip bg-[#0B4650]/40 text-white">{sv.category}</span>}
                    <span className="ml-auto"><User size={11} className="inline -mt-0.5"/> {sv.staff_ids.length}</span>
                  </div>
                </div>
              </button>
            ))}
            {services.length === 0 && <div className="col-span-full text-center text-[#8A9BA8] py-10">No services yet. Create one first.</div>}
          </div>
        )}

        {step === 1 && service && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <button onClick={()=>setStaffId("any")} className={cn("rounded-2xl neu-raised p-4 text-left", staffId==="any" && "ring-2 ring-[#E6FF2B]")}>
              <div className="font-display text-white">No preference</div>
              <div className="text-xs text-[#8A9BA8]">System auto-assigns a staff member.</div>
            </button>
            {service.staff_ids.map(id => {
              const s = getStaffById(id);
              if (!s) return null;
              return (
                <button key={id} onClick={()=>setStaffId(id)} className={cn("rounded-2xl neu-raised p-4 text-left flex items-center gap-3", staffId === id && "ring-2 ring-[#E6FF2B]")}>
                  <div className="h-12 w-12 rounded-full flex items-center justify-center font-display text-white" style={{ background: s.color+"40", border: `2px solid ${s.color}` }}>{s.full_name.split(" ").map(p=>p[0]).join("").slice(0,2)}</div>
                  <div>
                    <div className="font-display text-white">{s.full_name}</div>
                    <div className="text-xs text-[#8A9BA8] capitalize">{s.role}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {step === 2 && service && merchantId && (
          <DateTimeStep
            merchantId={merchantId}
            serviceId={service.id}
            staffId={staffId === "any" ? null : staffId}
            date={date}
            setDate={(d)=>{ setDate(d); setSlot(null); }}
            slot={slot}
            setSlot={setSlot}
          />
        )}

        {step === 3 && (
          <NeoCard>
            <Field label="Search existing contact">
              <NeoInput value={contactQ} onChange={e=>{ setContactQ(e.target.value); setContactId(null); }} placeholder="Name, email or phone"/>
            </Field>
            {contactQ && !contactId && (
              <div className="mt-2 rounded-xl neu-inset divide-y divide-[#1A6B78]/30 max-h-40 overflow-y-auto">
                {contacts.filter(c => (c.full_name+c.email+c.phone).toLowerCase().includes(contactQ.toLowerCase())).slice(0,5).map(c => (
                  <button key={c.id} onClick={()=>{ setContactId(c.id); setContactQ(c.full_name); }} className="block w-full text-left px-3 py-2 hover:bg-[#0B4650]/30">
                    <div className="text-sm text-white">{c.full_name}</div>
                    <div className="text-xs text-[#8A9BA8]">{c.email} · {c.phone}</div>
                  </button>
                ))}
              </div>
            )}
            <div className="border-t border-[#1A6B78]/30 my-4"/>
            <div className="text-sm text-[#8A9BA8] mb-2">Or add a new client</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Full name"><NeoInput value={newClient.name} onChange={e=>setNewClient({...newClient, name:e.target.value})}/></Field>
              <Field label="Email"><NeoInput type="email" value={newClient.email} onChange={e=>setNewClient({...newClient, email:e.target.value})}/></Field>
              <Field label="Phone"><NeoInput value={newClient.phone} onChange={e=>setNewClient({...newClient, phone:e.target.value})}/></Field>
            </div>
          </NeoCard>
        )}

        {step === 4 && service && slot && (
          <NeoCard>
            <h2 className="font-display text-white text-lg mb-3">Confirm booking</h2>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-[#8A9BA8]">Service</dt><dd className="text-white">{service.name}</dd>
              <dt className="text-[#8A9BA8]">Staff</dt><dd className="text-white">{slot.staffName}</dd>
              <dt className="text-[#8A9BA8]">Date</dt><dd className="text-white">{format(slot.startTime, "EEEE, d MMMM yyyy")}</dd>
              <dt className="text-[#8A9BA8]">Time</dt><dd className="text-white">{format(slot.startTime,"HH:mm")} – {format(slot.endTime,"HH:mm")}</dd>
              <dt className="text-[#8A9BA8]">Duration</dt><dd className="text-white">{service.duration_minutes} min</dd>
              <dt className="text-[#8A9BA8]">Client</dt><dd className="text-white">{contact?.full_name ?? newClient.name}</dd>
              <dt className="text-[#8A9BA8]">Price</dt><dd className="text-[#E6FF2B] font-display">{formatZAR(service.price)}</dd>
            </dl>
            <div className="mt-4">
              <Field label="Internal notes (staff only)"><NeoTextarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Any details for the team…"/></Field>
            </div>
          </NeoCard>
        )}

        <div className="flex justify-between items-center pt-2">
          <NeoButton variant="ghost" onClick={step === 0 ? () => navigate({to:"/calendar"}) : prev}>{step===0?"Cancel":"Back"}</NeoButton>
          {step < STEPS.length - 1 ? (
            <NeoButton onClick={next} disabled={!canContinue[step]}>Continue</NeoButton>
          ) : (
            <NeoButton onClick={confirm} disabled={create.isPending}>{create.isPending ? "Creating…" : "Confirm Booking"}</NeoButton>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function DateTimeStep({ merchantId, serviceId, staffId, date, setDate, slot, setSlot }: {
  merchantId: string; serviceId: string; staffId: string | null;
  date: Date | null; setDate: (d: Date) => void;
  slot: AvailableSlot | null; setSlot: (s: AvailableSlot) => void;
}) {
  const [viewMonth, setViewMonth] = useState(new Date());
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end: addDays(start, 41) });
  }, [viewMonth]);
  const today = startOfDay(new Date());

  useEffect(() => {
    if (!date) { setSlots([]); return; }
    setLoading(true);
    getAvailableSlots({ merchantId, serviceId, staffMemberId: staffId, targetDate: date })
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [date?.toDateString(), serviceId, staffId, merchantId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <NeoCard>
        <div className="flex items-center justify-between mb-3">
          <button onClick={()=>setViewMonth(addMonths(viewMonth,-1))} className="text-[#8A9BA8] hover:text-[#E6FF2B]">‹</button>
          <div className="font-display text-white">{format(viewMonth,"MMMM yyyy")}</div>
          <button onClick={()=>setViewMonth(addMonths(viewMonth,1))} className="text-[#8A9BA8] hover:text-[#E6FF2B]">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[#8A9BA8]">
          {["M","T","W","T","F","S","S"].map((d,i)=><div key={i}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 mt-1">
          {days.map(d => {
            const unavailable = isBefore(d, today);
            const selected = date && isSameDay(d, date);
            return (
              <button key={+d} disabled={unavailable} onClick={()=>setDate(d)} className={cn("h-9 text-xs rounded-lg", unavailable ? "opacity-30 cursor-not-allowed" : "hover:bg-[#0B4650]/40 text-white", selected && "bg-[#E6FF2B] text-[#0B4650] font-bold")}>
                {format(d,"d")}
              </button>
            );
          })}
        </div>
      </NeoCard>
      <NeoCard>
        <div className="font-display text-white mb-3">{date ? format(date,"EEEE, d MMMM") : "Select a date"}</div>
        {!date ? <div className="text-sm text-[#8A9BA8]">Pick a date on the left to see available times.</div>
          : loading ? <div className="text-sm text-[#8A9BA8]">Loading slots…</div>
          : slots.length === 0 ? <div className="text-sm text-[#8A9BA8]">No availability on this day.</div>
          : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[320px] overflow-y-auto">
              {slots.map(s => {
                const key = s.startTime.toISOString() + s.staffMemberId;
                const sel = slot && slot.startTime.getTime() === s.startTime.getTime() && slot.staffMemberId === s.staffMemberId;
                return (
                  <button key={key} onClick={()=>setSlot(s)} className={cn("py-2 rounded-full text-sm flex flex-col leading-tight", sel ? "bg-[#E6FF2B] text-[#0B4650] font-bold" : "bg-[#0B4650]/40 text-white hover:bg-[#0B4650]")}>
                    <span>{format(s.startTime,"HH:mm")}</span>
                    <span className="text-[9px] opacity-70 truncate px-1">{s.staffName.split(" ")[0]}</span>
                  </button>
                );
              })}
            </div>
          )}
      </NeoCard>
    </div>
  );
}
