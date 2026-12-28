"use client";

import { format, parseISO } from "date-fns";
import { useState } from "react";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { DatePicker, MonthPicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/field";
import { TextPopover } from "@/components/ui/text-popover";
import type { TradeFilters } from "@/lib/trading/filters";

type Range = "day" | "month" | "year";
const RANGES: readonly { value: Range; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

function dateLabel(value?: string) {
  if (!value) return "Any date";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value))
    return format(parseISO(value), "d MMM yyyy");
  if (/^\d{4}-\d{2}$/.test(value))
    return format(parseISO(`${value}-01`), "MMMM yyyy");
  return value;
}

export function TradeDateFilter({
  filters,
  onChange,
}: {
  filters: TradeFilters;
  onChange: (changes: Record<string, string | undefined>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<Range>(
    RANGES.find(({ value }) => value === filters.dateRange)?.value ?? "day",
  );
  const value = filters.dateRange === range ? filters.dateValue : undefined;
  function select(dateValue: string) {
    onChange({ dateRange: range, dateValue });
    setOpen(false);
  }
  return (
    <TextPopover
      label={dateLabel(filters.dateValue)}
      active={Boolean(filters.dateValue)}
      open={open}
      onOpenChange={setOpen}
    >
      <ChoiceGroup
        label="Date range"
        options={RANGES}
        value={range}
        onChange={setRange}
        className="mb-1 px-2"
      />
      {range === "day" ? (
        <DatePicker value={value} onSelect={select} />
      ) : range === "month" ? (
        <MonthPicker value={value} onSelect={select} />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            select(String(new FormData(event.currentTarget).get("year")));
          }}
          className="px-2 pb-2"
        >
          <Input
            name="year"
            aria-label="Year"
            type="number"
            min="2000"
            max="2100"
            required
            placeholder={String(new Date().getFullYear())}
            defaultValue={value}
          />
        </form>
      )}
    </TextPopover>
  );
}
