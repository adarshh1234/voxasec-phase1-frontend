import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          "flex h-9 w-full appearance-none rounded-lg border border-white/[0.1] bg-[#0A0A0A] pl-3 pr-8 text-sm text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F3A] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
        aria-hidden="true"
      />
    </div>
  );
});
Select.displayName = "Select";
