import { cn } from "@/lib/utils";
import { forwardRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}
export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      {label && <span className="text-[13px] font-medium text-[#8A9BA8]">{label}</span>}
      {children}
      {error ? <span className="text-xs text-[#EF4444]">{error}</span> : hint ? <span className="text-xs text-[#8A9BA8]">{hint}</span> : null}
    </label>
  );
}

const baseInput = "w-full px-4 py-2.5 rounded-xl bg-[#060D0E] border border-[#1A6B78] text-white placeholder:text-[#8A9BA8] focus:outline-none focus:border-[#E6FF2B] focus:shadow-[0_0_0_3px_rgba(230,255,43,0.15)] transition neu-inset";

export const NeoInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...rest }, ref) => (
  <input ref={ref} className={cn(baseInput, className)} {...rest} />
));
NeoInput.displayName = "NeoInput";

export const NeoTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...rest }, ref) => (
  <textarea ref={ref} rows={4} className={cn(baseInput, "resize-y", className)} {...rest} />
));
NeoTextarea.displayName = "NeoTextarea";
