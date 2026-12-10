"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-1",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              active
                ? "bg-[#1A1A1A] text-white border border-white/[0.08]"
                : "text-[#A1A1AA] hover:text-white border border-transparent"
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
