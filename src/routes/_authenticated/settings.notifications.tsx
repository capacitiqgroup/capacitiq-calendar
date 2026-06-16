import { createFileRoute } from "@tanstack/react-router";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { NeoButton } from "@/components/ui-x/NeoButton";

export const Route = createFileRoute("/_authenticated/settings/notifications")({ component: Notifs });
function Notifs() {
  return (
    <NeoCard>
      <h3 className="font-display text-white mb-3">Notifications</h3>
      <div className="space-y-2 text-sm text-[#D6D6D6]">
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="accent-[#E6FF2B]"/> Send booking confirmation email</label>
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="accent-[#E6FF2B]"/> Send 24h reminder</label>
        <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="accent-[#E6FF2B]"/> Send 2h reminder</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#E6FF2B]"/> Notify staff on new booking (real-time)</label>
      </div>
      <div className="text-right mt-4"><NeoButton>Save</NeoButton></div>
    </NeoCard>
  );
}
