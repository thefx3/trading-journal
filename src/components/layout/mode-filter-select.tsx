"use client";

import { TextSelect } from "@/components/ui/text-select";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { MODE_FILTERS, type ModeFilter } from "@/lib/trading/mode-filter";

/** Live, Study, Practice or All, kept in the URL. */
export function ModeFilterSelect({
  fallback,
  className,
}: {
  fallback: ModeFilter;
  className?: string;
}) {
  const [mode, setMode] = useModeFilter(fallback);
  return (
    <TextSelect
      aria-label="Show trades"
      value={mode}
      onChange={(event) => setMode(event.target.value as ModeFilter)}
      className={className ?? "font-normal text-muted"}
    >
      {MODE_FILTERS.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </TextSelect>
  );
}
