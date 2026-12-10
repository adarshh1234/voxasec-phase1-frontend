import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#F43F3A] text-white hover:bg-[#FF5A52] shadow-sm shadow-[#F43F3A]/20",
        secondary:
          "bg-[#1A1A1A] text-white border border-white/[0.08] hover:bg-white/[0.08] hover:border-white/[0.16]",
        outline:
          "border border-white/[0.12] bg-transparent text-white hover:bg-white/[0.05] hover:border-white/[0.2]",
        ghost: "bg-transparent text-[#A1A1AA] hover:text-white hover:bg-white/[0.06]",
        destructive:
          "bg-[#F43F3A]/15 text-[#F43F3A] border border-[#F43F3A]/30 hover:bg-[#F43F3A]/25",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-xl px-6 text-sm font-semibold",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
