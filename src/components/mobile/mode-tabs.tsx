"use client";

import { cn } from "@/lib/utils";
import type { JournalMode } from "@/types/database";

export type MobileMode = JournalMode | "all";

const MODES: { value: MobileMode; label: string; active: string }[] = [
  { value: "live", label: "Live", active: "text-live" },
  { value: "study", label: "Study", active: "text-study" },
  { value: "practice", label: "Practice", active: "text-practice" },
  { value: "all", label: "All", active: "text-primary" },
];

export function MobileModeTabs({
  value,
  onChange,
}: {
  value: MobileMode;
  onChange: (mode: MobileMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Journal mode"
      className="grid grid-cols-4 rounded-xl border border-border/80 bg-surface p-1"
    >
      {MODES.map((mode) => (
        <button
          key={mode.value}
          type="button"
          aria-pressed={value === mode.value}
          onClick={() => onChange(mode.value)}
          className={cn(
            "h-9 min-w-0 cursor-pointer rounded-lg text-xs font-medium text-muted transition",
            value === mode.value && ["bg-control-hover shadow-sm", mode.active],
          )}
        >
          {mode.label}
        </button>
      ))}
    </div>
  );
}
