import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "icon";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children?: ReactNode;
}

export function NeoButton({ variant = "primary", className, children, ...rest }: Props) {
  const base = "inline-flex items-center justify-center gap-2 font-display font-bold transition-all duration-150 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed";
  const styles: Record<Variant, string> = {
    primary: "px-5 py-2.5 rounded-full text-[#0B4650] bg-[#E6FF2B] neu-raised hover:shadow-[10px_10px_20px_#020708,-10px_-10px_20px_#101E20]",
    secondary: "px-5 py-2.5 rounded-full text-white border-2 border-[#0B4650] bg-transparent hover:bg-[#0B4650]/30",
    danger: "px-5 py-2.5 rounded-full text-[#EF4444] border-2 border-[#EF4444] bg-transparent hover:bg-[#EF4444]/10",
    ghost: "px-3 py-2 rounded-full text-[#8A9BA8] hover:text-[#E6FF2B]",
    icon: "h-10 w-10 rounded-full neu-raised text-[#E6FF2B] hover:shadow-[10px_10px_20px_#020708,-10px_-10px_20px_#101E20]",
  };
  return <button className={cn(base, styles[variant], className)} {...rest}>{children}</button>;
}
