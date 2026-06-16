import { createFileRoute } from "@tanstack/react-router";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { Field, NeoInput } from "@/components/ui-x/NeoInput";
import { NeoButton } from "@/components/ui-x/NeoButton";

export const Route = createFileRoute("/_authenticated/settings/payment")({ component: Payment });
function Payment() {
  return (
    <NeoCard>
      <h3 className="font-display text-white mb-3">Paystack</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Paystack public key"><NeoInput placeholder="pk_test_…"/></Field>
        <Field label="Subaccount code"><NeoInput placeholder="ACCT_…"/></Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-[#D6D6D6] mt-3">
        <input type="checkbox" className="accent-[#E6FF2B]"/> Require payment for all bookings
      </label>
      <div className="text-right mt-4"><NeoButton>Save</NeoButton></div>
    </NeoCard>
  );
}
