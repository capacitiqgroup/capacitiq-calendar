import { createFileRoute } from "@tanstack/react-router";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { Field, NeoTextarea } from "@/components/ui-x/NeoInput";
import { NeoButton } from "@/components/ui-x/NeoButton";
import { useEffect, useState } from "react";
import { useAppData } from "@/lib/data";
import { useSaveMerchant } from "@/lib/mutations";

export const Route = createFileRoute("/_authenticated/settings/cancellation")({ component: Cancel });
function Cancel() {
  const { merchant } = useAppData();
  const save = useSaveMerchant();
  const [policy, setPolicy] = useState("");
  useEffect(() => { if (merchant) setPolicy(merchant.cancellation_policy); }, [merchant?.id]);
  return (
    <NeoCard>
      <h3 className="font-display text-white mb-3">Cancellation policy</h3>
      <Field label="Policy shown to clients"><NeoTextarea value={policy} onChange={e=>setPolicy(e.target.value)}/></Field>
      <div className="text-right mt-4"><NeoButton onClick={()=>merchant && save.mutate({ id: merchant.id, patch: { cancellation_policy: policy } })} disabled={save.isPending}>Save</NeoButton></div>
    </NeoCard>
  );
}
