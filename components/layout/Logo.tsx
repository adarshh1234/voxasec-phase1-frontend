import Link from "next/link";
import { Shield } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F3A] rounded-lg", className)}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F43F3A]/60 bg-[#F43F3A]/10 text-[#F43F3A]">
        <Shield className="h-4 w-4" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="font-mono text-sm font-bold tracking-[0.18em] text-white">
          VOXASEC
        </span>
      )}
    </Link>
  );
}
