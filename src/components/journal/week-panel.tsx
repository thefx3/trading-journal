"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, format, isSameYear, parseISO, startOfWeek } from "date-fns";
import { useState, type ReactNode } from "react";
import { RValue } from "@/components/trades/result";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { TextPopover } from "@/components/ui/text-popover";
import { weekStart } from "@/lib/trading/date";
import { countLabel } from "@/lib/trading/format";
import { calculateWeeklyOverview } from "@/lib/trading/metrics";
import type { ModeFilter } from "@/lib/trading/mode-filter";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

/** The week of the active day, then its result, which counts Live only. */
export function WeekPanel({
  trades,
  tradesByDate,
  activeDate,
  todayKey,
  mode,
  onSelect,
  onJump,
  children,
}: {
  /** Every trade, whatever the filters: the weekly result ignores them. */
  trades: Trade[];
  /** The trades of the feed, oldest day first. */
  tradesByDate: Map<string, Trade[]>;
  activeDate: string;
  todayKey: string;
  mode: ModeFilter;
  /** A day of this week. */
  onSelect: (date: string) => void;
  /** Any date: the feed goes to the closest traded day before it. */
  onJump: (date: string) => void;
  children: ReactNode;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const monday = startOfWeek(parseISO(activeDate), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, index) =>
    format(addDays(monday, index), "yyyy-MM-dd"),
  );
  const firstDay = days[0]!;
  const lastDay = days[6]!;
  const tradedDays = [...tradesByDate.keys()];
  const latestDay = tradedDays.at(-1);
  // Weeks without a trade are skipped.
  const newerDay = tradedDays.find((day) => day > lastDay);
  const previousDay = tradedDays.findLast((day) => day < firstDay);
  // Both arrows open the first traded day of a week.
  const olderDay =
    previousDay && tradedDays.find((day) => day >= weekStart(previousDay));
  const weeklyMetrics = calculateWeeklyOverview(
    trades,
    lastDay < todayKey ? lastDay : todayKey,
  );
  const liveTradeCount = trades.filter(
    (trade) =>
      trade.journal_mode === "live" &&
      trade.trade_date >= firstDay &&
      trade.trade_date <= lastDay,
  ).length;
  return (
    <section
      aria-label="Week"
      className="sticky top-(--desktop-header) h-[calc(100dvh-var(--desktop-header))] overflow-y-auto border-r border-border px-3 py-5"
    >
      <div className="flex h-9 items-center pl-3 pr-0.5">
        <h1 className="mr-auto text-[17px] font-semibold tracking-[-0.01em]">
          {weekTitle(days, todayKey)}
        </h1>
        <TextPopover
          label="Choose a date"
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          trigger={
            <button
              type="button"
              aria-label="Choose a date"
              className="icon-button text-muted"
            >
              <CalendarDays aria-hidden className="size-4" />
            </button>
          }
        >
          <DatePicker
            value={activeDate}
            onSelect={(date) => {
              setPickerOpen(false);
              onJump(date);
            }}
          />
        </TextPopover>
        <button
          type="button"
          aria-label="Previous week"
          disabled={!olderDay}
          onClick={() => olderDay && onJump(olderDay)}
          className="icon-button"
        >
          <ChevronLeft aria-hidden className="size-[18px]" />
        </button>
        <button
          type="button"
          aria-label="Next week"
          disabled={!newerDay}
          onClick={() => newerDay && onJump(newerDay)}
          className="icon-button"
        >
          <ChevronRight aria-hidden className="size-[18px]" />
        </button>
      </div>
      <div className="mt-3.5 grid gap-0.5">
        {days.map((date) => (
          <DayButton
            key={date}
            date={date}
            trades={tradesByDate.get(date) ?? []}
            mode={mode}
            selected={date === activeDate}
            onSelect={() => onSelect(date)}
          />
        ))}
      </div>
      <div className="mx-3 mt-4 border-t border-border pt-4">
        <p className="flex items-baseline justify-between text-muted">
          {countLabel(liveTradeCount, mode === "live" ? "trade" : "live trade")}
          <RValue
            value={weeklyMetrics.cumulativeR}
            className="text-[19px] tracking-[-0.02em]"
          />
        </p>
        <div className="mt-2 flex justify-between text-muted">
          {children}
          {latestDay && latestDay !== activeDate ? (
            <Button
              type="button"
              className="text-primary"
              onClick={() => onJump(latestDay)}
            >
              {latestDay === todayKey ? "Today" : "Latest trade"}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** "21 to 27 December", "28 Dec to 3 Jan"; the year when it is not this one. */
function weekTitle(days: string[], todayKey: string) {
  const first = parseISO(days[0]!);
  const last = parseISO(days.at(-1)!);
  const title =
    first.getMonth() === last.getMonth()
      ? `${format(first, "d")} to ${format(last, "d MMMM")}`
      : `${format(first, "d MMM")} to ${format(last, "d MMM")}`;
  return isSameYear(first, parseISO(todayKey))
    ? title
    : `${title} ${format(last, "yyyy")}`;
}

function DayButton({
  date,
  trades,
  mode,
  selected,
  onSelect,
}: {
  date: string;
  trades: Trade[];
  mode: ModeFilter;
  selected: boolean;
  onSelect: () => void;
}) {
  // Modes are never added together: with every mode shown, count live trades.
  const counted =
    mode === "all"
      ? trades.filter((trade) => trade.journal_mode === "live")
      : trades;
  const symbols = [...new Set(trades.map((trade) => trade.instrument.symbol))];
  return (
    <button
      type="button"
      aria-current={selected ? "date" : undefined}
      disabled={!trades.length}
      onClick={onSelect}
      className={cn(
        "grid h-[58px] grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[11px] px-3 text-left",
        selected ? "bg-selection" : "enabled:hover:bg-panel",
        !trades.length && "text-muted",
      )}
    >
      <span className={cn("text-[17px]", trades.length && "font-medium")}>
        {format(parseISO(date), "d")}
      </span>
      <span className="min-w-0 leading-snug">
        <span className={cn("block", trades.length && "font-medium")}>
          {format(parseISO(date), "EEEE")}
        </span>
        {symbols.length ? (
          <span className="block truncate text-sm text-muted">
            {symbols.join(", ")}
          </span>
        ) : null}
      </span>
      {counted.length ? (
        <RValue
          value={counted.reduce(
            (sum, trade) => sum + Number(trade.realized_r ?? 0),
            0,
          )}
        />
      ) : null}
    </button>
  );
}
