import type { LucideIcon } from "lucide-react";
import { NeoButton } from "./NeoButton";

export function EmptyState({ icon: Icon, title, description, ctaLabel, onCta, secondaryLabel, onSecondary }: {
  icon: LucideIcon; title: string; description: string;
  ctaLabel?: string; onCta?: () => void;
  secondaryLabel?: string; onSecondary?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 rounded-2xl neu-raised">
      <div className="h-16 w-16 rounded-full neu-inset flex items-center justify-center mb-5">
        <Icon className="h-7 w-7 text-[#0B4650]" strokeWidth={1.5} />
      </div>
      <h3 className="font-display text-white text-lg mb-1">{title}</h3>
      <p className="text-sm text-[#8A9BA8] max-w-md mb-5">{description}</p>
      <div className="flex gap-3">
        {ctaLabel && <NeoButton onClick={onCta}>{ctaLabel}</NeoButton>}
        {secondaryLabel && <NeoButton variant="secondary" onClick={onSecondary}>{secondaryLabel}</NeoButton>}
      </div>
    </div>
  );
}
