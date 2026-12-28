"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  addMonths,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  format(new Date(2000, month, 1), "MMM"),
);

function Stepper({
  unit,
  onStep,
  children,
}: {
  unit: "month" | "year";
  onStep: (offset: -1 | 1) => void;
  children: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <button
        type="button"
        aria-label={`Previous ${unit}`}
        onClick={() => onStep(-1)}
        className="icon-button"
      >
        <ChevronLeft aria-hidden className="size-4" />
      </button>
      <span className="font-medium">{children}</span>
      <button
        type="button"
        aria-label={`Next ${unit}`}
        onClick={() => onStep(1)}
        className="icon-button"
      >
        <ChevronRight aria-hidden className="size-4" />
      </button>
    </div>
  );
}

function cellClass(selected: boolean, highlighted = false, dimmed = false) {
  return cn(
    "grid h-9 place-items-center rounded-lg text-sm hover:bg-track",
    highlighted && "font-medium text-primary",
    dimmed && "text-muted opacity-50",
    selected &&
      "bg-primary-solid font-medium text-on-primary opacity-100 hover:bg-primary-solid",
  );
}

/** Dates are "yyyy-MM-dd" strings. */
export function DatePicker({
  value,
  onSelect,
}: {
  value?: string;
  onSelect: (date: string) => void;
}) {
  const selected = value ? parseISO(value) : undefined;
  const [month, setMonth] = useState(() =>
    startOfMonth(selected ?? new Date()),
  );
  const start = startOfWeek(month, { weekStartsOn: 1 });
  const days = Array.from({ length: 42 }, (_, index) => addDays(start, index));
  return (
    <div>
      <Stepper
        unit="month"
        onStep={(offset) => setMonth((current) => addMonths(current, offset))}
      >
        {format(month, "MMMM yyyy")}
      </Stepper>
      <div className="grid grid-cols-7 text-center text-xs text-muted">
        {days.slice(0, 7).map((day) => (
          <span key={day.toISOString()} className="py-1">
            {format(day, "EEEEE")}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day) => (
          <button
            key={day.toISOString()}
            type="button"
            aria-label={format(day, "d MMMM yyyy")}
            aria-pressed={Boolean(selected && isSameDay(day, selected))}
            onClick={() => onSelect(format(day, "yyyy-MM-dd"))}
            className={cellClass(
              Boolean(selected && isSameDay(day, selected)),
              isToday(day),
              !isSameMonth(day, month),
            )}
          >
            {format(day, "d")}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Months are "yyyy-MM" strings. */
export function MonthPicker({
  value,
  onSelect,
}: {
  value?: string;
  onSelect: (month: string) => void;
}) {
  const [year, setYear] = useState(() =>
    value ? Number(value.slice(0, 4)) : new Date().getFullYear(),
  );
  return (
    <div>
      <Stepper
        unit="year"
        onStep={(offset) => setYear((current) => current + offset)}
      >
        {year}
      </Stepper>
      <div className="grid grid-cols-3 gap-1">
        {MONTHS.map((label, index) => {
          const month = `${year}-${String(index + 1).padStart(2, "0")}`;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={month === value}
              onClick={() => onSelect(month)}
              className={cellClass(
                month === value,
                month === format(new Date(), "yyyy-MM"),
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
