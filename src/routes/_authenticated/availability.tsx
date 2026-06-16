import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { NeoInput, Field } from "@/components/ui-x/NeoInput";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import { useAppData } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import {
  useSaveAvailabilityException,
  useDeleteAvailabilityException,
  useSaveStaff,
  useSaveMerchantDefaults,
} from "@/lib/mutations";
import { toast } from "sonner";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// 30-minute slot dropdown options, 00:00 .. 23:30
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? "00" : "30";
  return `${String(h).padStart(2, "0")}:${m}`;
});

export const Route = createFileRoute("/_authenticated/availability")({ component: Availability });

type Rule = { day: number; enabled: boolean; start: string; end: string };

const defaultWeek = (): Rule[] =>
  Array.from({ length: 7 }).map((_, i) => ({
    day: i,
    enabled: i >= 1 && i <= 6,
    start: "09:00",
    end: "17:00",
  }));

function Availability() {
  const { staff, merchantId } = useAppData();
  const [staffId, setStaffId] = useState<string | null>(null);
  const [rules, setRules] = useState<Rule[]>(defaultWeek());
  const [defaults, setDefaults] = useState<Rule[]>(defaultWeek());
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newExc, setNewExc] = useState({
    exception_date: "",
    exception_type: "unavailable" as "unavailable" | "custom_hours",
    start_time: "09:00",
    end_time: "17:00",
    reason: "",
  });

  const saveStaff = useSaveStaff();
  const saveDefaults = useSaveMerchantDefaults();
  const addExc = useSaveAvailabilityException();
  const delExc = useDeleteAvailabilityException();

  // default selected staff
  useEffect(() => {
    if (!staffId && staff[0]) setStaffId(staff[0].id);
  }, [staff, staffId]);

  // load staff rules
  useEffect(() => {
    if (!staffId) return;
    supabase.from("availability_rules").select("*").eq("staff_id", staffId).then(({ data }) => {
      setRules(
        Array.from({ length: 7 }).map((_, i) => {
          const found = (data ?? []).find((x: any) => x.day_of_week === i);
          return found
            ? { day: i, enabled: true, start: String(found.start_time).slice(0, 5), end: String(found.end_time).slice(0, 5) }
            : { day: i, enabled: false, start: "09:00", end: "17:00" };
        }),
      );
    });
  }, [staffId]);

  // load merchant defaults
  useEffect(() => {
    if (!merchantId) return;
    supabase
      .from("merchant_availability_defaults" as any)
      .select("*")
      .eq("merchant_id", merchantId)
      .then(({ data }) => {
        if (!data || (data as any[]).length === 0) {
          setDefaults(defaultWeek());
          return;
        }
        setDefaults(
          Array.from({ length: 7 }).map((_, i) => {
            const found = (data as any[]).find((x: any) => x.day_of_week === i);
            return found
              ? {
                  day: i,
                  enabled: !!found.is_active,
                  start: String(found.start_time).slice(0, 5),
                  end: String(found.end_time).slice(0, 5),
                }
              : { day: i, enabled: false, start: "09:00", end: "17:00" };
          }),
        );
      });
  }, [merchantId, saveDefaults.isPending]);

  // load exceptions
  useEffect(() => {
    if (!merchantId) return;
    supabase
      .from("availability_exceptions")
      .select("*")
      .eq("merchant_id", merchantId)
      .order("exception_date")
      .then(({ data }) => setExceptions(data ?? []));
  }, [merchantId, addExc.isPending, delExc.isPending]);

  const saveRules = async () => {
    if (!staffId) return;
    const s = staff.find(x => x.id === staffId);
    if (!s) return;
    await saveStaff.mutateAsync({
      id: s.id,
      full_name: s.full_name,
      email: s.email,
      phone: s.phone,
      role: s.role,
      color: s.color,
      is_active: s.is_active,
      is_bookable: s.is_bookable,
      weeklyRules: rules,
    });
  };

  const copyFromDefaults = () => {
    if (!staffId) return;
    if (!confirm("Overwrite this staff member's weekly schedule with the Business Defaults? You'll still need to click Save schedule to apply.")) return;
    setRules(defaults.map(d => ({ ...d })));
    toast.success("Copied — remember to Save schedule");
  };

  const doAddExc = async () => {
    if (!newExc.exception_date) {
      toast.error("Pick a date");
      return;
    }
    await addExc.mutateAsync({
      staff_id: staffId,
      exception_date: newExc.exception_date,
      exception_type: newExc.exception_type,
      start_time: newExc.exception_type === "custom_hours" ? newExc.start_time : undefined,
      end_time: newExc.exception_type === "custom_hours" ? newExc.end_time : undefined,
      reason: newExc.reason,
    });
    setShowAdd(false);
    setNewExc({ exception_date: "", exception_type: "unavailable", start_time: "09:00", end_time: "17:00", reason: "" });
  };

  return (
    <AppShell title="Availability">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* ---------- Business defaults ---------- */}
        <NeoCard>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-white">Business defaults</h3>
              <div className="text-xs text-[#8A9BA8]">Default opening hours used as the starting point for new staff and the public booking page.</div>
            </div>
            <NeoButton onClick={() => saveDefaults.mutate(defaults)} disabled={saveDefaults.isPending}>
              {saveDefaults.isPending ? "Saving…" : "Save defaults"}
            </NeoButton>
          </div>
          <div className="space-y-2">
            {defaults.map((r, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 flex items-center gap-2 text-sm text-white">
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={e => setDefaults(ds => ds.map((x, j) => (j === i ? { ...x, enabled: e.target.checked } : x)))}
                    className="accent-[#E6FF2B]"
                  />
                  {DAYS[r.day]}
                </label>
                <TimeSelect
                  value={r.start}
                  disabled={!r.enabled}
                  onChange={v => setDefaults(ds => ds.map((x, j) => (j === i ? { ...x, start: v } : x)))}
                  className="col-span-3"
                />
                <TimeSelect
                  value={r.end}
                  disabled={!r.enabled}
                  onChange={v => setDefaults(ds => ds.map((x, j) => (j === i ? { ...x, end: v } : x)))}
                  className="col-span-3"
                />
                <div className="col-span-3" />
              </div>
            ))}
          </div>
        </NeoCard>

        {/* ---------- Per-staff schedule ---------- */}
        <NeoCard>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="text-sm text-white">Staff member:</div>
            <select
              value={staffId ?? ""}
              onChange={e => setStaffId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#060D0E] border border-[#1A6B78] text-white neu-inset text-sm"
            >
              {staff.map(s => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
            <NeoButton variant="secondary" className="ml-auto" onClick={copyFromDefaults} disabled={!staffId}>
              Copy From Business Defaults
            </NeoButton>
            <NeoButton onClick={saveRules} disabled={saveStaff.isPending || !staffId}>
              {saveStaff.isPending ? "Saving…" : "Save schedule"}
            </NeoButton>
          </div>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Weekly schedule</h3>
          <div className="space-y-2">
            {rules.map((r, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 flex items-center gap-2 text-sm text-white">
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={e => setRules(rs => rs.map((x, j) => (j === i ? { ...x, enabled: e.target.checked } : x)))}
                    className="accent-[#E6FF2B]"
                  />
                  {DAYS[r.day]}
                </label>
                <TimeSelect
                  value={r.start}
                  disabled={!r.enabled}
                  onChange={v => setRules(rs => rs.map((x, j) => (j === i ? { ...x, start: v } : x)))}
                  className="col-span-3"
                />
                <TimeSelect
                  value={r.end}
                  disabled={!r.enabled}
                  onChange={v => setRules(rs => rs.map((x, j) => (j === i ? { ...x, end: v } : x)))}
                  className="col-span-3"
                />
                <div className="col-span-3" />
              </div>
            ))}
          </div>
        </NeoCard>

        {/* ---------- Exceptions ---------- */}
        <NeoCard>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-white">Date exceptions</h3>
            <NeoButton onClick={() => setShowAdd(v => !v)}>
              <Plus size={14} /> Add exception
            </NeoButton>
          </div>
          {showAdd && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-3 items-end">
              <Field label="Date">
                <NeoInput type="date" value={newExc.exception_date} onChange={e => setNewExc({ ...newExc, exception_date: e.target.value })} />
              </Field>
              <Field label="Type">
                <select
                  value={newExc.exception_type}
                  onChange={e => setNewExc({ ...newExc, exception_type: e.target.value as any })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#060D0E] border border-[#1A6B78] text-white neu-inset"
                >
                  <option value="unavailable">Unavailable</option>
                  <option value="custom_hours">Custom hours</option>
                </select>
              </Field>
              {newExc.exception_type === "custom_hours" && (
                <>
                  <Field label="Start">
                    <TimeSelect value={newExc.start_time} onChange={v => setNewExc({ ...newExc, start_time: v })} />
                  </Field>
                  <Field label="End">
                    <TimeSelect value={newExc.end_time} onChange={v => setNewExc({ ...newExc, end_time: v })} />
                  </Field>
                </>
              )}
              <Field label="Reason">
                <NeoInput value={newExc.reason} onChange={e => setNewExc({ ...newExc, reason: e.target.value })} />
              </Field>
              <div className="md:col-span-5 text-right">
                <NeoButton onClick={doAddExc} disabled={addExc.isPending}>Add</NeoButton>
              </div>
            </div>
          )}
          <div className="divide-y divide-[#1A6B78]/30">
            {exceptions.length === 0 && <div className="text-sm text-[#8A9BA8]">No exceptions yet.</div>}
            {exceptions.map((e: any) => (
              <div key={e.id} className="flex items-center gap-3 py-2">
                <div className="text-sm text-white w-28">{e.exception_date}</div>
                <div className="text-xs text-[#8A9BA8] flex-1">
                  {e.reason || "(no reason)"} —{" "}
                  {e.exception_type === "unavailable"
                    ? "Blocked"
                    : `${String(e.start_time).slice(0, 5)}-${String(e.end_time).slice(0, 5)}`}
                  {e.staff_id ? ` · ${staff.find(s => s.id === e.staff_id)?.full_name ?? "Staff"}` : " · All staff"}
                </div>
                <button onClick={() => delExc.mutate(e.id)} className={cn("text-[#EF4444] hover:opacity-80")}>
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        </NeoCard>
      </div>
    </AppShell>
  );
}

function TimeSelect({
  value,
  onChange,
  disabled,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={e => onChange(e.target.value)}
      className={cn(
        "px-3 py-2.5 rounded-xl bg-[#060D0E] border border-[#1A6B78] text-white neu-inset text-sm disabled:opacity-50",
        className,
      )}
    >
      {TIME_OPTIONS.map(t => (
        <option key={t} value={t}>{t}</option>
      ))}
    </select>
  );
}
