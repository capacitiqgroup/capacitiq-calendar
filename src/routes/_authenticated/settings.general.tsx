import { createFileRoute } from "@tanstack/react-router";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { Field, NeoInput } from "@/components/ui-x/NeoInput";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { useEffect, useState } from "react";
import { useAppData } from "@/lib/data";
import { useSaveMerchant } from "@/lib/mutations";

export const Route = createFileRoute("/_authenticated/settings/general")({ component: General });
function General() {
  const { merchant } = useAppData();
  const save = useSaveMerchant();
  const [form, setForm] = useState({ business_name: "", email: "", phone: "", timezone: "", currency: "", min_advance_notice_minutes: 60, max_advance_days: 60 });
  useEffect(() => {
    if (!merchant) return;
    setForm({
      business_name: merchant.business_name, email: merchant.email, phone: merchant.phone,
      timezone: merchant.timezone, currency: merchant.currency,
      min_advance_notice_minutes: merchant.min_advance_notice, max_advance_days: merchant.max_advance_days,
    });
  }, [merchant?.id]);
  const onSave = () => merchant && save.mutate({ id: merchant.id, patch: form });
  return (
    <NeoCard>
      <h3 className="font-display text-white mb-3">General</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Business name"><NeoInput value={form.business_name} onChange={e=>setForm({...form, business_name:e.target.value})}/></Field>
        <Field label="Email"><NeoInput value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/></Field>
        <Field label="Phone"><NeoInput value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})}/></Field>
        <Field label="Timezone"><NeoInput value={form.timezone} onChange={e=>setForm({...form, timezone:e.target.value})}/></Field>
        <Field label="Currency"><NeoInput value={form.currency} onChange={e=>setForm({...form, currency:e.target.value})}/></Field>
        <Field label="Min advance notice (min)"><NeoInput type="number" value={form.min_advance_notice_minutes} onChange={e=>setForm({...form, min_advance_notice_minutes:+e.target.value})}/></Field>
        <Field label="Max advance days"><NeoInput type="number" value={form.max_advance_days} onChange={e=>setForm({...form, max_advance_days:+e.target.value})}/></Field>
      </div>
      <div className="text-right mt-4"><NeoButton onClick={onSave} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</NeoButton></div>
    </NeoCard>
  );
}
