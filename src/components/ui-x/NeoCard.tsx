import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: "raised" | "raised-sm" | "inset";
  children?: ReactNode;
  hover?: boolean;
}

export function NeoCard({ variant = "raised", hover, className, children, ...rest }: Props) {
  const cls = variant === "raised" ? "neu-raised" : variant === "raised-sm" ? "neu-raised-sm" : "neu-inset";
  return (
    <div className={cn("rounded-2xl p-5", cls, hover && "neu-hover cursor-pointer", className)} {...rest}>
      {children}
    </div>
  );
}
