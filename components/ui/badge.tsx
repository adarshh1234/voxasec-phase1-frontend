import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase font-mono transition-colors",
  {
    variants: {
      variant: {
        default: "border-white/[0.1] bg-white/[0.04] text-[#A1A1AA]",
        accent: "border-[#F43F3A]/40 bg-[#F43F3A]/10 text-[#FF8A80]",
        deterministic: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        ai: "border-violet-400/35 bg-violet-500/10 text-violet-300",
        outline: "border-white/[0.12] bg-transparent text-[#A1A1AA]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
