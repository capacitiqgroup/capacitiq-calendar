import { createFileRoute, useParams } from "@tanstack/react-router";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Field, NeoInput } from "@/components/ui-x/NeoInput";
import { Check, ChevronRight, Clock } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addDays, addMonths, eachDayOfInterval, format, isBefore, isSameDay, startOfDay, startOfMonth, startOfWeek } from "date-fns";
import { cn } from "@/lib/utils";
import { formatZAR } from "@/lib/session";
import { supabase } from "@/integrations/supabase/client";
import { getAvailableSlots, type AvailableSlot } from "@/lib/slots";
import { createSlotHold, releaseSlotHold } from "@/lib/mutations";

export const Route = createFileRoute("/book/$slug")({ component: PublicBooking });

const STEPS = ["Service","Date & Time","Your details","Confirm"] as const;

type Merchant = { id: string; business_name: string; booking_page_title: string | null; booking_page_description: string | null; booking_confirmation_message: string | null; auto_confirm: boolean };
type Service = { id: string; name: string; description: string | null; duration_minutes: number; price_cents: number; color: string; is_active: boolean };

function PublicBooking() {
  const { slug } = useParams({ from: "/book/$slug" });
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<string|null>(null);
  const [date, setDate] = useState<Date|null>(null);
  const [slot, setSlot] = useState<AvailableSlot|null>(null);
  const [holdId, setHoldId] = useState<string | null>(null);
  const [client, setClient] = useState({ name:"", email:"", phone:"" });
  const [done, setDone] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: m } = await supabase.from("merchants").select("id, business_name, booking_page_title, booking_page_description, booking_confirmation_message, auto_confirm").eq("slug", slug).maybeSingle();
      if (cancelled) return;
      if (!m) { setLoading(false); return; }
      setMerchant(m as Merchant);
      const { data: s } = await supabase.from("services").select("id, name, description, duration_minutes, price_cents, color, is_active").eq("merchant_id", m.id).eq("is_active", true);
      if (!cancelled) { setServices((s ?? []) as Service[]); setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  // Release hold on unmount
  useEffect(() => () => { if (holdId) releaseSlotHold(holdId); }, [holdId]);

  const svc = services.find(s => s.id === serviceId) ?? null;

  const pickSlot = async (s: AvailableSlot) => {
    if (!merchant || !svc) return;
    if (holdId) await releaseSlotHold(holdId);
    try {
      const token = crypto.randomUUID();
      const hold = await createSlotHold({
        merchantId: merchant.id, serviceId: svc.id, staffId: s.staffMemberId,
        starts_at: s.startTime, ends_at: s.endTime, sessionToken: token,
      });
      setHoldId(hold.id);
      setSlot(s);
      setStep(2);
    } catch (e: any) {
      setError(e?.message ?? "Could not hold this slot");
    }
  };

  const confirm = async () => {
    if (!merchant || !svc || !slot) return;
    setConfirming(true);
    setError(null);
    try {
      let contactId: string | null = null;
      // Check if a blocked contact with this email/phone exists
      if (client.email || client.phone) {
        const orParts: string[] = [];
        if (client.email) orParts.push(`email.eq.${client.email}`);
        if (client.phone) orParts.push(`phone.eq.${client.phone}`);
        const { data: existing } = await supabase.from("contacts").select("id, is_blocked").eq("merchant_id", merchant.id).or(orParts.join(",")).maybeSingle();
        if (existing?.is_blocked) {
          throw new Error("We are unable to accept a booking at this time. Please contact us directly.");
        }
        if (existing?.id) contactId = existing.id;
      }
      if (!contactId) {
        const { data: contact, error: cErr } = await supabase.from("contacts").insert({
          merchant_id: merchant.id, name: client.name, email: client.email || null, phone: client.phone || null,
        }).select().single();
        if (cErr) throw cErr;
        contactId = contact.id;
      }

      const { data: bk, error: bErr } = await supabase.from("bookings").insert({
        merchant_id: merchant.id, service_id: svc.id, staff_id: slot.staffMemberId, contact_id: contactId,
        starts_at: slot.startTime.toISOString(), ends_at: slot.endTime.toISOString(),
        status: merchant.auto_confirm ? "confirmed" : "pending", source: "link",
        price_cents: svc.price_cents,
      }).select().single();
      if (bErr) throw bErr;

      await supabase.from("booking_activity").insert({
        merchant_id: merchant.id, booking_id: bk.id, activity_type: "created", description: "Created via public booking page",
      });

      if (holdId) { await releaseSlotHold(holdId); setHoldId(null); }
      setDone(true);
    } catch (e: any) {
      setError(e?.message ?? "Could not create booking");
    } finally {
      setConfirming(false);
    }
  };

  if (loading) return <Shell><div className="text-center text-[#8A9BA8] py-20">Loading…</div></Shell>;
  if (!merchant) return <Shell><div className="text-center text-[#8A9BA8] py-20">Booking page not found.</div></Shell>;

  return (
    <Shell title={merchant.booking_page_title ?? merchant.business_name} subtitle={merchant.booking_page_description ?? `Book with ${merchant.business_name}`}>
      {done ? (
        <NeoCard className="text-center py-10">
          <div className="h-16 w-16 rounded-full neu-raised mx-auto mb-3 flex items-center justify-center text-[#22C55E]"><Check size={28} strokeWidth={1.5}/></div>
          <h2 className="font-display text-white text-2xl">Booking {merchant.auto_confirm ? "confirmed" : "received"}</h2>
          <p className="text-sm text-[#8A9BA8] mt-1">{merchant.booking_confirmation_message ?? "We'll be in touch shortly."}</p>
        </NeoCard>
      ) : (
        <>
          <NeoCard className="flex items-center gap-2 overflow-x-auto">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2 shrink-0">
                <div className={cn("h-7 w-7 rounded-full flex items-center justify-center text-xs font-display", i < step ? "bg-[#22C55E] text-white" : i === step ? "bg-[#E6FF2B] text-[#0B4650]" : "bg-[#0B4650] text-[#8A9BA8]")}>{i<step?<Check size={12}/>:i+1}</div>
                <span className={cn("text-xs hidden md:inline", i===step?"text-white":"text-[#8A9BA8]")}>{s}</span>
                {i < STEPS.length - 1 && <ChevronRight size={12} className="text-[#8A9BA8] hidden md:inline"/>}
              </div>
            ))}
          </NeoCard>

          {error && <NeoCard className="text-[#EF4444] text-sm">{error}</NeoCard>}

          {step === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {services.map(sv => (
                <button key={sv.id} onClick={()=>{ setServiceId(sv.id); setStep(1); }} className={cn("rounded-2xl neu-raised text-left overflow-hidden", serviceId===sv.id && "ring-2 ring-[#E6FF2B]")}>
                  <div className="h-2" style={{ background: sv.color }}/>
                  <div className="p-4">
                    <div className="font-display text-white">{sv.name}</div>
                    <div className="text-xs text-[#8A9BA8] mt-1 line-clamp-2">{sv.description}</div>
                    <div className="flex items-center gap-3 mt-3 text-xs"><Clock size={12} strokeWidth={1.5}/> {sv.duration_minutes} min<span className="ml-auto text-[#E6FF2B] font-display">{sv.price_cents === 0 ? "Free" : formatZAR(sv.price_cents/100)}</span></div>
                  </div>
                </button>
              ))}
              {services.length === 0 && <div className="col-span-full text-center text-[#8A9BA8] py-8">No services available right now.</div>}
            </div>
          )}

          {step === 1 && svc && (
            <SlotPicker merchantId={merchant.id} serviceId={svc.id} date={date} setDate={setDate} onPick={pickSlot} />
          )}

          {step === 2 && (
            <NeoCard>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Full name"><NeoInput value={client.name} onChange={e=>setClient({...client, name:e.target.value})}/></Field>
                <Field label="Email"><NeoInput type="email" value={client.email} onChange={e=>setClient({...client, email:e.target.value})}/></Field>
                <Field label="Phone"><NeoInput value={client.phone} onChange={e=>setClient({...client, phone:e.target.value})}/></Field>
              </div>
              <div className="text-right mt-4"><NeoButton onClick={()=>setStep(3)} disabled={!client.name.trim()}>Continue</NeoButton></div>
            </NeoCard>
          )}

          {step === 3 && svc && slot && (
            <NeoCard>
              <h2 className="font-display text-white text-lg mb-3">Confirm your booking</h2>
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-[#8A9BA8]">Service</dt><dd>{svc.name}</dd>
                <dt className="text-[#8A9BA8]">When</dt><dd>{format(slot.startTime,"d MMM HH:mm")} – {format(slot.endTime,"HH:mm")}</dd>
                <dt className="text-[#8A9BA8]">Staff</dt><dd>{slot.staffName}</dd>
                <dt className="text-[#8A9BA8]">Name</dt><dd>{client.name}</dd>
                <dt className="text-[#8A9BA8]">Price</dt><dd className="text-[#E6FF2B] font-display">{formatZAR(svc.price_cents/100)}</dd>
              </dl>
              <div className="text-right mt-4"><NeoButton onClick={confirm} disabled={confirming}>{confirming ? "Confirming…" : "Confirm"}</NeoButton></div>
            </NeoCard>
          )}
        </>
      )}
    </Shell>
  );
}

function Shell({ children, title, subtitle }: { children: React.ReactNode; title?: string; subtitle?: string }) {
  return (
    <div className="min-h-screen bg-[#060D0E] text-white">
      <header className="px-6 py-6 text-center border-b border-[#1A6B78]/30">
        <div className="font-display text-2xl text-white">{title ?? "Book online"}</div>
        {subtitle && <div className="text-xs text-[#8A9BA8] mt-1">{subtitle}</div>}
      </header>
      <main className="max-w-3xl mx-auto p-4 md:p-6 space-y-5">{children}</main>
    </div>
  );
}

function SlotPicker({ merchantId, serviceId, date, setDate, onPick }: {
  merchantId: string; serviceId: string; date: Date | null; setDate: (d:Date)=>void; onPick: (s: AvailableSlot)=>void;
}) {
  const [m, setM] = useState(new Date());
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const today = startOfDay(new Date());
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(m), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end: addDays(start, 41) });
  }, [m]);

  useEffect(() => {
    if (!date) { setSlots([]); return; }
    setLoading(true);
    getAvailableSlots({ merchantId, serviceId, staffMemberId: null, targetDate: date })
      .then(setSlots).catch(()=>setSlots([])).finally(()=>setLoading(false));
  }, [date?.toDateString(), serviceId, merchantId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <NeoCard>
        <div className="flex items-center justify-between mb-3">
          <button onClick={()=>setM(addMonths(m,-1))} className="text-[#8A9BA8] hover:text-[#E6FF2B]">‹</button>
          <div className="font-display text-white">{format(m,"MMMM yyyy")}</div>
          <button onClick={()=>setM(addMonths(m,1))} className="text-[#8A9BA8] hover:text-[#E6FF2B]">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[#8A9BA8]">
          {["M","T","W","T","F","S","S"].map((d,i)=><div key={i}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 mt-1">
          {days.map(d => {
            const dis = isBefore(d, today);
            const sel = date && isSameDay(d,date);
            return <button key={+d} disabled={dis} onClick={()=>setDate(d)} className={cn("h-9 text-xs rounded-lg", dis?"opacity-30":"hover:bg-[#0B4650]/40 text-white", sel && "bg-[#E6FF2B] text-[#0B4650] font-bold")}>{format(d,"d")}</button>;
          })}
        </div>
      </NeoCard>
      <NeoCard>
        <div className="font-display text-white mb-3">{date ? format(date,"EEEE, d MMMM") : "Pick a date"}</div>
        {!date ? <div className="text-sm text-[#8A9BA8]">Select a date.</div>
          : loading ? <div className="text-sm text-[#8A9BA8]">Loading…</div>
          : slots.length === 0 ? <div className="text-sm text-[#8A9BA8]">No times available.</div>
          : (
            <div className="grid grid-cols-3 gap-2 max-h-[320px] overflow-y-auto">
              {slots.map(s => (
                <button key={s.startTime.toISOString()+s.staffMemberId} onClick={()=>onPick(s)} className="py-2 rounded-full text-sm bg-[#0B4650]/40 text-white hover:bg-[#E6FF2B] hover:text-[#0B4650]">
                  {format(s.startTime,"HH:mm")}
                </button>
              ))}
            </div>
          )}
      </NeoCard>
    </div>
  );
}
