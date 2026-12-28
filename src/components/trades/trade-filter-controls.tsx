"use client";

import { Button } from "@/components/ui/button";
import { TextPopover } from "@/components/ui/text-popover";
import { TextSelect } from "@/components/ui/text-select";
import { SESSION_LABELS, TIMEFRAMES } from "@/lib/trading/config";
import { parseTimeframeFilter, type TradeFilters } from "@/lib/trading/filters";
import { cn } from "@/lib/utils";

const SELECTS: readonly {
  key: "direction" | "result" | "session" | "validity" | "execution";
  any: string;
  options: readonly (readonly [string, string])[];
}[] = [
  {
    key: "direction",
    any: "Any direction",
    options: [
      ["long", "Long"],
      ["short", "Short"],
    ],
  },
  {
    key: "result",
    any: "Any result",
    options: [
      ["win", "Win"],
      ["loss", "Loss"],
      ["be", "Break-even"],
    ],
  },
  {
    key: "session",
    any: "Any session",
    options: Object.entries(SESSION_LABELS),
  },
  {
    key: "validity",
    any: "Any validity",
    options: [
      ["valid", "Valid"],
      ["invalid", "Invalid"],
    ],
  },
  {
    key: "execution",
    any: "Any execution",
    options: [
      ["good", "Good"],
      ["bad", "Bad"],
    ],
  },
];

const FILTER_KEYS = [
  "instrument",
  "timeframes",
  "dateRange",
  "dateValue",
  ...SELECTS.map(({ key }) => key),
] as const;

export function readTradeFilters(params: {
  get: (key: string) => string | null;
}): TradeFilters {
  return Object.fromEntries(
    FILTER_KEYS.flatMap((key) => {
      const value = params.get(key);
      return value ? [[key, value]] : [];
    }),
  );
}

/** Filters shared by the Trades page (a row) and the journal (a column). */
export function TradeFilterControls({
  filters,
  instruments,
  onChange,
  className,
  children,
}: {
  filters: TradeFilters;
  instruments: string[];
  onChange: (changes: Record<string, string | undefined>) => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex text-muted", className)}>
      <TextSelect
        aria-label="Instrument"
        value={filters.instrument ?? ""}
        onChange={(event) => onChange({ instrument: event.target.value })}
        className={cn("font-normal", filters.instrument && "text-primary")}
      >
        <option value="">Any instrument</option>
        {instruments.map((symbol) => (
          <option key={symbol}>{symbol}</option>
        ))}
      </TextSelect>
      {SELECTS.map(({ key, any, options }) => (
        <TextSelect
          key={key}
          aria-label={any.replace("Any ", "")}
          value={filters[key] ?? ""}
          onChange={(event) => onChange({ [key]: event.target.value })}
          className={cn("font-normal", filters[key] && "text-primary")}
        >
          <option value="">{any}</option>
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </TextSelect>
      ))}
      <TimeframeFilter
        value={filters.timeframes}
        onChange={(timeframes) => onChange({ timeframes })}
      />
      {children}
      {Object.keys(filters).length ? (
        <Button
          type="button"
          variant="quiet"
          onClick={() =>
            onChange(
              Object.fromEntries(FILTER_KEYS.map((key) => [key, undefined])),
            )
          }
          className="w-fit"
        >
          Clear
        </Button>
      ) : null}
    </div>
  );
}

function TimeframeFilter({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string) => void;
}) {
  const selected = parseTimeframeFilter(value);
  const label = selected.length ? selected.join(", ") : "Any timeframe";
  return (
    <TextPopover label={label} active={selected.length > 0}>
      <p className="mb-1 text-sm text-muted">Trades with every selected one</p>
      <div className="grid grid-cols-4 gap-1">
        {TIMEFRAMES.map((timeframe) => {
          const active = selected.includes(timeframe);
          return (
            <button
              key={timeframe}
              type="button"
              aria-pressed={active}
              onClick={() =>
                onChange(
                  TIMEFRAMES.filter((item) =>
                    item === timeframe ? !active : selected.includes(item),
                  ).join(","),
                )
              }
              className={cn(
                "h-9 rounded-lg text-sm",
                active
                  ? "bg-selection font-medium text-primary"
                  : "hover:bg-track",
              )}
            >
              {timeframe}
            </button>
          );
        })}
      </div>
    </TextPopover>
  );
}
