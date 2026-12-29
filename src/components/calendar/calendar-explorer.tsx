"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { addMonths, format, isValid, parseISO } from "date-fns";
import { Fragment, useState } from "react";
import { TradeCalendar } from "@/components/calendar/trade-calendar";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import { Page } from "@/components/layout/page";
import { RValue } from "@/components/trades/result";
import { Button } from "@/components/ui/button";
import { MonthPicker } from "@/components/ui/date-picker";
import { Stat } from "@/components/ui/stat";
import { TextPopover } from "@/components/ui/text-popover";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { useUrlQuery } from "@/hooks/use-url-query";
import { calculateMetrics } from "@/lib/trading/metrics";
import { DESKTOP_MODE, filterByMode } from "@/lib/trading/mode-filter";
import type { Trade } from "@/types/database";

export function CalendarExplorer({
  trades,
  todayKey,
}: {
  trades: Trade[];
  todayKey: string;
}) {
  const { params, update } = useUrlQuery();
  const [mode] = useModeFilter(DESKTOP_MODE);
  const [pickerOpen, setPickerOpen] = useState(false);
  const currentMonth = todayKey.slice(0, 7);
  const requested = params.get("month") ?? "";
  const month =
    /^\d{4}-\d{2}$/.test(requested) && isValid(parseISO(`${requested}-01`))
      ? requested
      : currentMonth;
  const firstDay = parseISO(`${month}-01`);

  function open(next: string) {
    setPickerOpen(false);
    update({ month: next === currentMonth ? undefined : next }, "push");
  }
  const step = (offset: -1 | 1) =>
    open(format(addMonths(firstDay, offset), "yyyy-MM"));

  return (
    <Page
      title={format(firstDay, "MMMM yyyy")}
      meta={
        // On a phone, always a line of its own: the arrows stay in place
        // whatever the length of the month.
        <span className="flex items-baseline max-lg:-ml-2 max-lg:w-[calc(100vw-32px)]">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => step(-1)}
            className="icon-button"
          >
            <ChevronLeft aria-hidden className="size-[18px]" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => step(1)}
            className="icon-button"
          >
            <ChevronRight aria-hidden className="size-[18px]" />
          </button>
          <TextPopover
            label="Choose a month"
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            trigger={
              <button
                type="button"
                aria-label="Choose a month"
                className="icon-button"
              >
                <CalendarDays aria-hidden className="size-4" />
              </button>
            }
          >
            <MonthPicker value={month} onSelect={open} />
          </TextPopover>
          {month === currentMonth ? null : (
            <Button
              type="button"
              variant="quiet"
              onClick={() => open(currentMonth)}
              className="ml-2 h-9"
            >
              Today
            </Button>
          )}
          <span className="ml-auto lg:hidden">
            <ModeFilterSelect fallback={DESKTOP_MODE} />
          </span>
        </span>
      }
      actions={
        <MonthSummary
          trades={trades.filter((trade) => trade.trade_date.startsWith(month))}
        />
      }
    >
      <TradeCalendar
        trades={filterByMode(trades, mode)}
        summaryTrades={trades}
        month={firstDay}
        todayKey={todayKey}
      />
    </Page>
  );
}

/** Monthly statistics count live trades only, whatever the mode filter. */
function MonthSummary({ trades }: { trades: Trade[] }) {
  const live = filterByMode(trades, "live");
  const metrics = calculateMetrics(live);
  const daily = new Map<string, number>();
  for (const { trade_date, realized_r } of live)
    daily.set(
      trade_date,
      (daily.get(trade_date) ?? 0) + Number(realized_r ?? 0),
    );
  const greenDays = [...daily.values()].filter((value) => value > 0).length;
  if (!metrics.total) return <p className="text-muted">No live trade</p>;
  return (
    <dl
      aria-label="Live trades of the month"
      className="flex justify-between gap-x-2 max-lg:mb-1.5 max-lg:mt-3 max-lg:w-[calc(100vw-40px)] lg:gap-x-9"
    >
      <Stat label="total">
        <RValue value={metrics.totalR} />
      </Stat>
      <Stat label={metrics.total === 1 ? "trade" : "trades"}>
        {metrics.total}
      </Stat>
      <Stat label="W / L / BE">
        <Slashed
          values={[metrics.wins, metrics.losses, metrics.breakEven]}
          colors={["text-positive", "text-negative"]}
        />
      </Stat>
      <Stat label="win rate">{metrics.winRate.toFixed(0)}%</Stat>
      <Stat label="green days">
        <Slashed values={[greenDays, daily.size]} />
      </Stat>
    </dl>
  );
}

/** "5 / 4 / 0" with quiet separators; a zero has no colour. */
function Slashed({
  values,
  colors = [],
}: {
  values: number[];
  colors?: string[];
}) {
  return values.map((value, index) => (
    <Fragment key={index}>
      {index ? (
        <span className="mx-0.5 font-normal text-muted opacity-50">/</span>
      ) : null}
      <span className={value ? colors[index] : undefined}>{value}</span>
    </Fragment>
  ));
}
