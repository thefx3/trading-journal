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
import { Switch } from "@/components/ui/switch";
import { TextPopover } from "@/components/ui/text-popover";
import { useCalendarResults } from "@/hooks/use-calendar-results";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { useUrlQuery } from "@/hooks/use-url-query";
import { calculateMetrics } from "@/lib/trading/metrics";
import { groupBy } from "@/lib/group-by";
import {
  countedTrades,
  DESKTOP_MODE,
  filterByMode,
  totalR,
} from "@/lib/trading/mode-filter";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

export function CalendarExplorer({
  trades,
  todayKey,
  initialResultsOnly,
}: {
  trades: Trade[];
  todayKey: string;
  initialResultsOnly: boolean;
}) {
  const { params, update } = useUrlQuery();
  const [mode] = useModeFilter(DESKTOP_MODE);
  const [resultsOnly, setResultsOnly] = useCalendarResults(initialResultsOnly);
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
      // As wide as the longest month: the arrows beside it never move.
      titleClassName="lg:min-w-[228px]"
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
          <Switch
            label="P&L"
            checked={resultsOnly}
            onChange={setResultsOnly}
            className="ml-2 lg:ml-3"
          />
          {/* Keeps its place when hidden. */}
          <Button
            type="button"
            variant="quiet"
            onClick={() => open(currentMonth)}
            className={cn(
              "ml-2 h-9 lg:ml-4",
              month === currentMonth && "invisible",
            )}
          >
            Today
          </Button>
          <span className="ml-auto lg:hidden">
            <ModeFilterSelect fallback={DESKTOP_MODE} />
          </span>
        </span>
      }
      actions={
        <MonthSummary
          trades={countedTrades(trades, mode).filter((trade) =>
            trade.trade_date.startsWith(month),
          )}
        />
      }
    >
      <TradeCalendar
        trades={filterByMode(trades, mode)}
        mode={mode}
        resultsOnly={resultsOnly}
        month={firstDay}
        todayKey={todayKey}
      />
    </Page>
  );
}

/** Fixed columns: only the figures change from one month to the next. */
function MonthSummary({ trades }: { trades: Trade[] }) {
  const metrics = calculateMetrics(trades);
  const days = [...groupBy(trades, (trade) => trade.trade_date).values()];
  const greenDays = days.filter((day) => totalR(day)! > 0).length;
  return (
    <dl
      aria-label="Result of the month"
      className="grid grid-cols-[minmax(0,62fr)_minmax(0,43fr)_minmax(0,78fr)_minmax(0,54fr)_minmax(0,73fr)] gap-x-1.5 max-lg:mb-1.5 max-lg:mt-3 max-lg:w-[calc(100vw-40px)] max-lg:[&_dd]:text-[clamp(16px,4.8vw,19px)] lg:grid-cols-[84px_44px_104px_58px_72px] lg:gap-x-6"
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
        <Slashed values={[greenDays, days.length]} />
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
