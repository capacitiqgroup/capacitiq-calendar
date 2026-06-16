import { createFileRoute } from "@tanstack/react-router";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { useAppData } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/settings/widget")({ component: Widget });
function Widget() {
  const { merchant } = useAppData();
  const slug = merchant?.booking_page_slug ?? "";
  const code = `<script src="https://cdn.capacitiqsites.co.za/widget.js" data-merchant="${slug}"></script>`;
  return (
    <NeoCard>
      <h3 className="font-display text-white mb-3">Embed widget</h3>
      <p className="text-sm text-[#8A9BA8] mb-3">Paste this script tag into your website to embed a booking button.</p>
      <pre className="rounded-xl neu-inset p-3 text-[11px] text-[#D6D6D6] overflow-x-auto">{code}</pre>
    </NeoCard>
  );
}
