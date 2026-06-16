import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { Field, NeoInput, NeoTextarea } from "@/components/ui-x/NeoInput";
import { useState } from "react";
import { useSaveContact, useDeleteContact } from "@/lib/mutations";
import { useNavigate } from "@tanstack/react-router";
import type { ContactRow } from "@/lib/data";

export function ContactForm({ contact }: { contact?: ContactRow }) {
  const navigate = useNavigate();
  const save = useSaveContact();
  const del = useDeleteContact();
  const [form, setForm] = useState({
    name: contact?.full_name ?? "",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    notes: contact?.notes ?? "",
    is_blocked: contact?.is_blocked ?? false,
  });

  const onSave = async () => {
    if (!form.name.trim()) return;
    await save.mutateAsync({ id: contact?.id, ...form });
    navigate({ to: "/contacts" });
  };

  const onDelete = async () => {
    if (!contact) return;
    if (!confirm("Delete this contact?")) return;
    await del.mutateAsync(contact.id);
    navigate({ to: "/contacts" });
  };

  return (
    <AppShell
      title={contact ? `Edit · ${contact.full_name}` : "Add Contact"}
      topRight={
        <div className="flex gap-2">
          {contact && <NeoButton variant="danger" onClick={onDelete}>Delete</NeoButton>}
          <NeoButton onClick={onSave} disabled={save.isPending || !form.name.trim()}>{save.isPending ? "Saving…" : "Save"}</NeoButton>
        </div>
      }
    >
      <div className="max-w-2xl mx-auto">
        <NeoCard>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Full name"><NeoInput value={form.name} onChange={e=>setForm({...form, name:e.target.value})}/></Field>
            <Field label="Email"><NeoInput type="email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/></Field>
            <Field label="Phone"><NeoInput value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})}/></Field>
          </div>
          <div className="mt-3"><Field label="Notes"><NeoTextarea value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})}/></Field></div>
          <label className="flex items-center gap-2 text-sm text-[#D6D6D6] mt-3">
            <input type="checkbox" checked={form.is_blocked} onChange={e=>setForm({...form, is_blocked:e.target.checked})} className="accent-[#EF4444]"/>
            Block this contact from booking
          </label>
        </NeoCard>
      </div>
    </AppShell>
  );
}
