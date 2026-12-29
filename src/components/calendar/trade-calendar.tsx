import { addDays, format, isSameMonth, startOfWeek } from "date-fns";
import Link from "next/link";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { RValue } from "@/components/trades/result";
import { groupBy } from "@/lib/group-by";
import { outcomeOf } from "@/lib/trading/charts";
import { JOURNAL_MODES } from "@/lib/trading/config";
import { countLabel } from "@/lib/trading/format";
import {
  countedTrades,
  totalR,
  type ModeFilter,
} from "@/lib/trading/mode-filter";
import { cn } from "@/lib/utils";
import type { JournalMode, Trade } from "@/types/database";

/** The most that a month can touch: every month then has the same size. */
const WEEKS = 6;
const GRID =
  "grid grid-cols-7 lg:grid-cols-[repeat(7,minmax(0,1fr))_140px] max-lg:grid-rows-[minmax(0,1fr)_34px]";
const MODE_STYLES: Record<JournalMode, string> = {
  live: "text-live",
  study: "text-study",
  practice: "text-practice",
};

/**
 * The size never depends on the trades. With the charts, the rows have a fixed
 * height and the page scrolls; with `resultsOnly`, they share the screen.
 */
export function TradeCalendar({
  trades,
  mode,
  resultsOnly,
  month,
  todayKey,
}: {
  /** The trades of `mode`. */
  trades: Trade[];
  mode: ModeFilter;
  resultsOnly: boolean;
  month: Date;
  todayKey: string;
}) {
  const start = startOfWeek(month, { weekStartsOn: 1 });
  const weeks = Array.from({ length: WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (__, day) => addDays(start, week * 7 + day)),
  );
  const tradesByDate = groupBy(trades, (trade) => trade.trade_date);
  const counted = countedTrades(trades, mode);
  return (
    <div
      data-hide-scrollbar
      className={cn(
        "-mx-5 grid overflow-hidden border-y border-border lg:mx-0 lg:rounded-card lg:border",
        resultsOnly
          ? // The screen, less what is above and below the calendar.
            "h-[calc(100dvh-var(--mobile-nav)-env(safe-area-inset-bottom)-env(safe-area-inset-top)-182px)] grid-rows-[40px_repeat(6,minmax(88px,1fr))] max-lg:min-h-[570px] lg:h-[calc(100dvh-var(--desktop-header)-121px)] lg:min-h-[456px] lg:grid-rows-[40px_repeat(6,minmax(69px,1fr))]"
          : "grid-rows-[40px_repeat(6,106px)] lg:grid-rows-[40px_repeat(6,180px)]",
      )}
    >
      <div className="grid grid-cols-7 text-sm text-muted lg:grid-cols-[repeat(7,minmax(0,1fr))_140px]">
        {weeks[0]!.map((day) => (
          <div
            key={day.toISOString()}
            className="px-1 py-2.5 text-center lg:px-3 lg:text-left"
          >
            {format(day, "EEE")}
          </div>
        ))}
        <div className="hidden border-l border-border bg-panel px-[18px] py-2.5 lg:block">
          Week
        </div>
      </div>
      {weeks.map((days) => (
        <div
          key={days[0]!.toISOString()}
          className={cn(GRID, "border-t border-border")}
        >
          {days.map((day) => {
            const date = format(day, "yyyy-MM-dd");
            return (
              <CalendarDay
                key={date}
                date={date}
                trades={tradesByDate.get(date) ?? []}
                mode={mode}
                resultsOnly={resultsOnly}
                outside={!isSameMonth(day, month)}
                today={date === todayKey}
              />
            );
          })}
          <WeekSummary
            trades={counted}
            compact={resultsOnly}
            first={format(days[0]!, "yyyy-MM-dd")}
            last={format(days[6]!, "yyyy-MM-dd")}
          />
        </div>
      ))}
    </div>
  );
}

function CalendarDay({
  date,
  trades,
  mode,
  resultsOnly,
  outside,
  today,
}: {
  date: string;
  trades: Trade[];
  mode: ModeFilter;
  resultsOnly: boolean;
  outside: boolean;
  today: boolean;
}) {
  const realizedR = totalR(countedTrades(trades, mode));
  const uncounted = trades.length > 0 && realizedR === undefined;
  const symbols = [...new Set(trades.map((trade) => trade.instrument.symbol))];
  const chart = trades.find((trade) => trade.images[0]?.signed_url)?.images[0];
  // A single live trade is the usual case and needs no label.
  const showModes =
    trades.length > 1 || trades.some((trade) => trade.journal_mode !== "live");
  const coloured = resultsOnly && realizedR !== undefined;
  return (
    <Link
      href={`/journal/${date}`}
      // A prefetch would bring no data, at the cost of a request per day.
      prefetch={false}
      data-outcome={coloured ? outcomeOf(realizedR) : undefined}
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden border-border px-1 py-1 text-sm focus-visible:-outline-offset-2 lg:px-3 lg:py-2.5 [&:not(:first-child)]:border-l",
        coloured ? "outcome-badge hover:brightness-110" : "hover:bg-panel",
        outside && "opacity-40",
      )}
    >
      <span className="flex h-6 shrink-0 items-center gap-x-1.5 max-lg:justify-center">
        <span
          className={cn(
            "leading-6",
            today
              ? "grid size-6 shrink-0 place-items-center rounded-full bg-primary-solid font-medium text-on-primary lg:-ml-1.5"
              : !trades.length && "text-muted",
          )}
        >
          {format(new Date(`${date}T12:00:00`), "d")}
        </span>
        {resultsOnly ? null : (
          <>
            <span className="hidden min-w-0 truncate text-muted lg:inline">
              {symbols.join(", ")}
            </span>
            {realizedR === undefined ? null : (
              <RValue value={realizedR} className="ml-auto hidden lg:inline" />
            )}
          </>
        )}
      </span>
      {realizedR === undefined ? null : (
        <span
          className={cn(
            "grid min-h-0 flex-1 place-items-center",
            // Centred in the whole cell, not under the date.
            resultsOnly ? "lg:absolute lg:inset-0" : "lg:hidden",
          )}
        >
          <RValue
            value={realizedR}
            className={
              resultsOnly
                ? "text-[clamp(12px,3.6vw,17px)] font-semibold tracking-[-0.02em] lg:text-[clamp(20px,2vw,30px)]"
                : "text-xs"
            }
          />
        </span>
      )}
      {resultsOnly ? null : (
        <span className="mt-2 hidden h-[106px] shrink-0 lg:flex">
          {chart ? <ChartCanvas image={chart} alt="" sizes="300px" /> : null}
        </span>
      )}
      {uncounted || (showModes && !resultsOnly) ? (
        <ModeCounts
          trades={trades}
          className={cn(
            uncounted
              ? "max-lg:my-auto max-lg:justify-center max-lg:text-[10px]"
              : "max-lg:hidden",
            resultsOnly
              ? "lg:absolute lg:inset-0 lg:items-center lg:justify-center"
              : "lg:mt-1",
          )}
        />
      ) : null}
    </Link>
  );
}

function ModeCounts({
  trades,
  className,
}: {
  trades: Trade[];
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex gap-x-2 overflow-hidden whitespace-nowrap text-xs max-lg:flex-col max-lg:items-center max-lg:leading-[11px]",
        className,
      )}
    >
      {[...groupBy(trades, (trade) => trade.journal_mode)].map(
        ([mode, modeTrades]) => (
          <span key={mode} className={MODE_STYLES[mode]}>
            {modeTrades.length} {JOURNAL_MODES[mode].label.toLowerCase()}
          </span>
        ),
      )}
    </span>
  );
}

function WeekSummary({
  trades,
  compact,
  first,
  last,
}: {
  /** The trades that count, for every week. */
  trades: Trade[];
  compact: boolean;
  first: string;
  last: string;
}) {
  const week = trades.filter(
    (trade) => trade.trade_date >= first && trade.trade_date <= last,
  );
  const realizedR = totalR(week);
  const days = [...groupBy(week, (trade) => trade.trade_date).values()];
  const green = days.filter((day) => totalR(day)! > 0).length;
  return (
    <aside
      className={cn(
        "col-span-7 flex items-center gap-x-3 overflow-hidden whitespace-nowrap border-border bg-panel px-5 text-sm text-muted max-lg:border-t lg:col-span-1 lg:flex-col lg:items-start lg:border-l lg:px-[18px]",
        compact ? "lg:justify-center" : "lg:py-2.5",
      )}
    >
      {realizedR === undefined ? (
        "No trades"
      ) : (
        <>
          <RValue
            value={realizedR}
            className="block text-[17px] leading-6 tracking-[-0.01em]"
          />
          <span className="block leading-[19px]">
            {countLabel(week.length, "trade")}
          </span>
          <span className="block leading-[19px]">
            {green}/{days.length} green days
          </span>
        </>
      )}
    </aside>
  );
}
