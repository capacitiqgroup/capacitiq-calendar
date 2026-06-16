import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Field, NeoInput, NeoTextarea } from "@/components/ui-x/NeoInput";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Smartphone, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/data";
import { useSaveMerchant } from "@/lib/mutations";

export const Route = createFileRoute("/_authenticated/booking-page")({ component: BookingPage });

function BookingPage() {
  const { merchant, services } = useAppData();
  const save = useSaveMerchant();
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [confirmMsg, setConfirmMsg] = useState("");
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [preview, setPreview] = useState<"mobile"|"desktop">("desktop");

  useEffect(() => {
    if (!merchant) return;
    setSlug(merchant.booking_page_slug);
    setTitle(merchant.booking_page_title);
    setDesc(merchant.booking_page_description);
    setConfirmMsg(merchant.booking_confirmation_message);
    setAutoConfirm(merchant.auto_confirm);
  }, [merchant?.id]);

  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/book/${slug}`;
  const embed = `<iframe src="${url}" width="100%" height="800" frameborder="0"></iframe>`;

  const onSave = () => {
    if (!merchant) return;
    save.mutate({ id: merchant.id, patch: {
      slug, booking_page_title: title, booking_page_description: desc,
      booking_confirmation_message: confirmMsg, auto_confirm: autoConfirm,
    }});
  };

  return (
    <AppShell title="Booking Page" topRight={<NeoButton onClick={onSave} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</NeoButton>}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <NeoCard>
            <h3 className="font-display text-white mb-3">Page settings</h3>
            <Field label="Slug"><NeoInput value={slug} onChange={e=>setSlug(e.target.value)}/></Field>
            <div className="text-xs text-[#8A9BA8] mt-1 mb-3 truncate">{url}</div>
            <Field label="Page title"><NeoInput value={title} onChange={e=>setTitle(e.target.value)}/></Field>
            <div className="mt-3"><Field label="Description"><NeoTextarea value={desc} onChange={e=>setDesc(e.target.value)}/></Field></div>
            <div className="mt-3"><Field label="Confirmation message"><NeoTextarea value={confirmMsg} onChange={e=>setConfirmMsg(e.target.value)}/></Field></div>
            <label className="flex items-center gap-2 text-sm text-[#D6D6D6] mt-3">
              <input type="checkbox" checked={autoConfirm} onChange={e=>setAutoConfirm(e.target.checked)} className="accent-[#E6FF2B]"/>
              Auto-confirm bookings from the public page
            </label>
          </NeoCard>

          <NeoCard>
            <h3 className="font-display text-white mb-3">Display</h3>
            <div className="text-sm text-[#D6D6D6] mb-2">Services on booking page</div>
            <div className="flex flex-wrap gap-2">
              {services.filter(s=>s.is_active).map(s=> <span key={s.id} className="chip bg-[#0B4650]/40 text-white">{s.name}</span>)}
              {services.filter(s=>s.is_active).length === 0 && <span className="text-xs text-[#8A9BA8]">Activate services to display them.</span>}
            </div>
          </NeoCard>

          <NeoCard>
            <h3 className="font-display text-white mb-3">Share</h3>
            <div className="flex items-center gap-2">
              <NeoInput readOnly value={url}/>
              <button className="h-10 w-10 rounded-full neu-raised-sm flex items-center justify-center text-[#E6FF2B]" onClick={()=>navigator.clipboard?.writeText(url)} title="Copy"><Copy size={14} strokeWidth={1.5}/></button>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <div className="bg-white p-3 rounded-xl"><QRCodeSVG value={url} size={120}/></div>
              <div className="text-xs text-[#8A9BA8]">Scan to open the booking page. Download as PNG for print.</div>
            </div>
            <div className="mt-4">
              <div className="text-[13px] text-[#8A9BA8] mb-1">Embed code</div>
              <pre className="rounded-xl neu-inset p-3 text-[11px] text-[#D6D6D6] overflow-x-auto">{embed}</pre>
            </div>
          </NeoCard>
        </div>

        <div>
          <div className="flex items-center justify-end gap-2 mb-2">
            <button onClick={()=>setPreview("mobile")} className={cn("h-9 w-9 rounded-full flex items-center justify-center", preview==="mobile" ? "bg-[#E6FF2B] text-[#0B4650]" : "text-[#8A9BA8]")}><Smartphone size={14} strokeWidth={1.5}/></button>
            <button onClick={()=>setPreview("desktop")} className={cn("h-9 w-9 rounded-full flex items-center justify-center", preview==="desktop" ? "bg-[#E6FF2B] text-[#0B4650]" : "text-[#8A9BA8]")}><Monitor size={14} strokeWidth={1.5}/></button>
          </div>
          <div className={cn("mx-auto rounded-2xl neu-raised overflow-hidden", preview==="mobile" ? "max-w-[360px]" : "")}>
            <div className="bg-[#0B4650] p-6 text-center">
              <div className="font-display text-white text-2xl">{title}</div>
              <div className="text-sm text-white/80 mt-1">{desc}</div>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {services.filter(s=>s.is_active).slice(0,4).map(sv => (
                <div key={sv.id} className="rounded-xl neu-raised-sm p-3">
                  <div className="font-display text-white text-sm">{sv.name}</div>
                  <div className="text-xs text-[#8A9BA8]">{sv.duration_minutes} min · R {sv.price}</div>
                  <div className="mt-2"><NeoButton className="text-xs py-1.5">Book</NeoButton></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
