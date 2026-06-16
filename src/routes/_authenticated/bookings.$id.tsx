import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { NeoInput, NeoTextarea, Field } from "@/components/ui-x/NeoInput";
import { StatusChip, PayChip, Chip } from "@/components/ui-x/StatusChip";
import { format, addMinutes, parseISO } from "date-fns";
import { Calendar, Check, Copy, CreditCard, Mail, Phone, RefreshCw, Send, Trash2, X } from "lucide-react";
import { formatZAR } from "@/lib/session";
import { useEffect, useState } from "react";
import { useAppData } from "@/lib/data";
import { useUpdateBookingStatus, useUpdateBookingNotes, useRecordPayment, useRescheduleBooking, useCreateBooking } from "@/lib/mutations";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { generateBookingPayment } from "@/lib/paystack.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/bookings/$id")({ component: BookingDetail });

function BookingDetail() {
  const { id } = useParams({ from: "/bookings/$id" });
  const navigate = useNavigate();
  const { getBookingById, getServiceById, getContactById, getStaffById, isLoading } = useAppData();
  const updateStatus = useUpdateBookingStatus();
  const saveNote = useUpdateBookingNotes();
  const recordPay = useRecordPayment();
  const reschedule = useRescheduleBooking();
  const createBooking = useCreateBooking();

  const b = getBookingById(id);
  const [note, setNote] = useState("");
  const [activity, setActivity] = useState<any[]>([]);
  const [showPay, setShowPay] = useState(false);
  const [payForm, setPayForm] = useState({ amount: 0, method: "cash", reference: "", notes: "" });
  const [showResched, setShowResched] = useState(false);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedTime, setReschedTime] = useState("");
  const [payLink, setPayLink] = useState<{ url: string; ref: string } | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const callGeneratePayment = useServerFn(generateBookingPayment);

  useEffect(() => { if (b) setNote(b.internal_notes ?? ""); }, [b?.id, b?.internal_notes]);
  useEffect(() => {
    if (!b) return;
    supabase.from("booking_activity").select("*").eq("booking_id", b.id).order("created_at", { ascending: false })
      .then(({ data }) => setActivity(data ?? []));
    setPayForm(p => ({ ...p, amount: Math.max(0, b.price - b.amount_paid) }));
  }, [b?.id]);

  if (!b) return <AppShell title="Booking"><NeoCard>{isLoading ? "Loading…" : "Booking not found."}</NeoCard></AppShell>;

  const sv = getServiceById(b.service_id);
  const c = getContactById(b.contact_id);
  const st = getStaffById(b.staff_member_id);

  const doReschedule = async () => {
    if (!reschedDate || !reschedTime || !sv) return;
    const starts = parseISO(`${reschedDate}T${reschedTime}:00`);
    const ends = addMinutes(starts, sv.duration_minutes);
    await reschedule.mutateAsync({ id: b.id, starts_at: starts, ends_at: ends });
    setShowResched(false);
  };

  const duplicate = async () => {
    if (!sv) return;
    await createBooking.mutateAsync({
      service_id: b.service_id, staff_id: b.staff_member_id, contact_id: b.contact_id,
      starts_at: b.start_time, ends_at: b.end_time, price: b.price, status: "pending", source: "manual",
    });
    navigate({ to: "/bookings" });
  };

  return (
    <AppShell title={`Booking · ${sv?.name ?? ""}`}>
      <div className="max-w-6xl mx-auto space-y-5">
        <NeoCard>
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="font-display text-white text-2xl">{sv?.name ?? "—"}</div>
              <div className="text-2xl font-display mt-1" style={{ color: "#E6FF2B" }}>
                {format(b.start_time,"EEEE, d MMM · HH:mm")}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Chip>{sv?.duration_minutes ?? 0} min</Chip>
                <StatusChip status={b.status as any}/>
                <PayChip status={b.payment_status as any}/>
                <Chip>via {b.source}</Chip>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[#8A9BA8]">Booking ID</div>
              <div className="font-mono text-xs text-white">{b.id.slice(0,8)}…</div>
            </div>
          </div>
        </NeoCard>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            {c && (
              <NeoCard>
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-12 w-12 rounded-full bg-[#0B4650] flex items-center justify-center text-white font-display">{c.full_name.split(" ").map(p=>p[0]).join("").slice(0,2)}</div>
                  <div className="flex-1">
                    <div className="font-display text-white">{c.full_name}</div>
                    <div className="text-xs text-[#8A9BA8]">{c.total_bookings} previous bookings</div>
                  </div>
                  <Link to="/contacts/$id" params={{ id: c.id }}><NeoButton variant="secondary">View profile</NeoButton></Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                  {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-[#D6D6D6] hover:text-[#E6FF2B]"><Mail size={14} strokeWidth={1.5}/>{c.email}</a>}
                  {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-[#D6D6D6] hover:text-[#E6FF2B]"><Phone size={14} strokeWidth={1.5}/>{c.phone}</a>}
                </div>
              </NeoCard>
            )}

            <NeoCard>
              <h3 className="font-display text-white mb-3">Booking info</h3>
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-[#8A9BA8]">Service</dt><dd className="text-white">{sv?.name ?? "—"}</dd>
                <dt className="text-[#8A9BA8]">Staff</dt><dd className="text-white">{st?.full_name ?? "—"}</dd>
                <dt className="text-[#8A9BA8]">Date</dt><dd className="text-white">{format(b.start_time,"d MMM yyyy")}</dd>
                <dt className="text-[#8A9BA8]">Time</dt><dd className="text-white">{format(b.start_time,"HH:mm")} – {format(b.end_time,"HH:mm")}</dd>
                <dt className="text-[#8A9BA8]">Source</dt><dd className="text-white capitalize">{b.source}</dd>
                <dt className="text-[#8A9BA8]">Created</dt><dd className="text-white">{format(b.created_at,"d MMM, HH:mm")}</dd>
              </dl>
            </NeoCard>

            <NeoCard>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-white">Payment</h3>
                <div className="text-[#E6FF2B] font-display text-xl">{formatZAR(b.price)}</div>
              </div>
              <div className="flex flex-wrap gap-2 text-sm mb-3">
                <Chip>Paid: {formatZAR(b.amount_paid)}</Chip>
                <PayChip status={b.payment_status as any}/>
              </div>
              <div className="flex flex-wrap gap-2">
                <NeoButton variant="secondary" onClick={()=>setShowPay(v=>!v)}>Record Payment</NeoButton>
                <NeoButton
                  onClick={async () => {
                    setGenLoading(true);
                    try {
                      const r = await callGeneratePayment({ data: { booking_id: b.id } });
                      setPayLink({ url: r.authorization_url, ref: r.reference });
                    } catch (e: any) {
                      toast.error(e?.message ?? "Could not generate payment link");
                    } finally { setGenLoading(false); }
                  }}
                  disabled={genLoading || b.payment_status === "paid"}
                ><CreditCard size={14}/> {genLoading ? "Generating…" : "Generate Payment Link"}</NeoButton>
                <NeoButton variant="ghost" onClick={()=>recordPay.mutate({ booking_id: b.id, amount: 0, method: "waived", bookingPrice: b.price, bookingPaid: b.price })}>Waive</NeoButton>
              </div>
              {showPay && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Field label="Amount (ZAR)"><NeoInput type="number" value={payForm.amount} onChange={e=>setPayForm({...payForm, amount:+e.target.value})}/></Field>
                  <Field label="Method">
                    <select value={payForm.method} onChange={e=>setPayForm({...payForm, method:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-[#060D0E] border border-[#1A6B78] text-white neu-inset">
                      <option value="cash">Cash</option><option value="card">Card</option><option value="eft">EFT / Transfer</option><option value="paystack">Paystack</option><option value="other">Other</option>
                    </select>
                  </Field>
                  <Field label="Reference"><NeoInput value={payForm.reference} onChange={e=>setPayForm({...payForm, reference:e.target.value})}/></Field>
                  <Field label="Notes"><NeoInput value={payForm.notes} onChange={e=>setPayForm({...payForm, notes:e.target.value})}/></Field>
                  <div className="md:col-span-2 text-right">
                    <NeoButton onClick={async () => { await recordPay.mutateAsync({ booking_id: b.id, amount: payForm.amount, method: payForm.method, reference: payForm.reference, notes: payForm.notes, bookingPrice: b.price, bookingPaid: b.amount_paid }); setShowPay(false); }} disabled={recordPay.isPending}>Save payment</NeoButton>
                  </div>
                </div>
              )}
            </NeoCard>

            <NeoCard>
              <h3 className="font-display text-white mb-3">Internal notes</h3>
              <Field><NeoTextarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Add a note visible only to staff…"/></Field>
              <div className="mt-2 text-right"><NeoButton onClick={()=>saveNote.mutate({ id: b.id, internal_notes: note })} disabled={saveNote.isPending}>Save note</NeoButton></div>
            </NeoCard>
          </div>

          <div className="space-y-5">
            <NeoCard>
              <h3 className="font-display text-white mb-3">Actions</h3>
              <div className="grid grid-cols-1 gap-2">
                {b.status !== "confirmed" && <NeoButton onClick={()=>updateStatus.mutate({ id: b.id, status: "confirmed" })}><Check size={14}/> Confirm booking</NeoButton>}
                <NeoButton variant="secondary" onClick={()=>updateStatus.mutate({ id: b.id, status: "completed" })}><Check size={14}/> Mark as Completed</NeoButton>
                <NeoButton variant="secondary" onClick={()=>updateStatus.mutate({ id: b.id, status: "no_show" })}><X size={14}/> Mark as No-Show</NeoButton>
                <NeoButton variant="secondary" onClick={()=>setShowResched(v=>!v)}><RefreshCw size={14}/> Reschedule</NeoButton>
                <NeoButton variant="secondary" onClick={duplicate}><Copy size={14}/> Duplicate</NeoButton>
                <NeoButton variant="danger" onClick={()=>{ const r = prompt("Cancellation reason (optional)") ?? ""; updateStatus.mutate({ id: b.id, status: "cancelled", reason: r }); }}><Trash2 size={14}/> Cancel Booking</NeoButton>
              </div>
              {showResched && (
                <div className="mt-3 space-y-2">
                  <Field label="New date"><NeoInput type="date" value={reschedDate} onChange={e=>setReschedDate(e.target.value)}/></Field>
                  <Field label="New time"><NeoInput type="time" value={reschedTime} onChange={e=>setReschedTime(e.target.value)}/></Field>
                  <NeoButton onClick={doReschedule} disabled={reschedule.isPending}>Confirm reschedule</NeoButton>
                </div>
              )}
            </NeoCard>

            <NeoCard>
              <h3 className="font-display text-white mb-3">Activity timeline</h3>
              <ul className="space-y-3 text-sm">
                {activity.length === 0 && (
                  <li className="flex gap-3">
                    <div className="h-7 w-7 rounded-full neu-raised-sm flex items-center justify-center text-[#E6FF2B] shrink-0"><Calendar size={13} strokeWidth={1.5}/></div>
                    <div>
                      <div className="text-white">Booking created</div>
                      <div className="text-xs text-[#8A9BA8]">{format(b.created_at,"d MMM HH:mm")}</div>
                    </div>
                  </li>
                )}
                {activity.map((e: any) => (
                  <li key={e.id} className="flex gap-3">
                    <div className="h-7 w-7 rounded-full neu-raised-sm flex items-center justify-center text-[#E6FF2B] shrink-0"><Send size={13} strokeWidth={1.5}/></div>
                    <div>
                      <div className="text-white">{e.description ?? e.activity_type}</div>
                      <div className="text-xs text-[#8A9BA8]">{format(new Date(e.created_at),"d MMM HH:mm")}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </NeoCard>
          </div>
        </div>
      </div>
      {payLink && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={()=>setPayLink(null)}>
          <div className="bg-[#060D0E] neu-raised-lg rounded-2xl p-6 w-full max-w-lg" onClick={e=>e.stopPropagation()}>
            <h3 className="font-display text-white text-lg mb-2">Payment link generated</h3>
            <p className="text-xs text-[#8A9BA8] mb-3">Reference: <span className="font-mono">{payLink.ref}</span></p>
            <div className="flex gap-2 items-stretch">
              <input readOnly value={payLink.url} className="flex-1 px-3 py-2 rounded-xl bg-[#0B1416] border border-[#1A6B78] text-white text-xs neu-inset" />
              <NeoButton onClick={() => { navigator.clipboard.writeText(payLink.url); toast.success("Link copied"); }}><Copy size={14}/> Copy</NeoButton>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <NeoButton variant="ghost" onClick={()=>setPayLink(null)}>Close</NeoButton>
              <a href={payLink.url} target="_blank" rel="noreferrer"><NeoButton>Open</NeoButton></a>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
