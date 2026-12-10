"use client";

import { cn } from "@/lib/utils";
import type { MobileMode } from "@/lib/trading/mobile";

const MODES: { value: MobileMode; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "study", label: "Study" },
  { value: "practice", label: "Practice" },
  { value: "all", label: "All" },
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
      className="grid grid-cols-4 border-b border-border bg-background"
    >
      {MODES.map((mode) => (
        <button
          key={mode.value}
          type="button"
          aria-pressed={value === mode.value}
          onClick={() => onChange(mode.value)}
          className={cn(
            "relative h-12 min-w-0 cursor-pointer text-sm font-medium text-muted transition-colors after:absolute after:inset-x-3 after:bottom-[-1px] after:h-0.5 after:bg-transparent",
            value === mode.value &&
              "font-semibold text-primary after:bg-primary",
          )}
        >
          {mode.label}
        </button>
      ))}
    </div>
  );
}
