import { addDays, format, isSameMonth, startOfWeek } from "date-fns";
import Link from "next/link";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { RValue } from "@/components/trades/result";
import { groupBy } from "@/lib/group-by";
import { JOURNAL_MODES } from "@/lib/trading/config";
import { countLabel } from "@/lib/trading/format";
import { cn } from "@/lib/utils";
import type { JournalMode, Trade } from "@/types/database";

const GRID = "grid grid-cols-7 lg:grid-cols-[repeat(7,minmax(0,1fr))_140px]";
const MODE_STYLES: Record<JournalMode, string> = {
  live: "text-live",
  study: "text-study",
  practice: "text-practice",
};

/** `trades` fill the days; `summaryTrades` feed the weekly results. */
export function TradeCalendar({
  trades,
  summaryTrades,
  month,
  todayKey,
}: {
  trades: Trade[];
  summaryTrades: Trade[];
  month: Date;
  todayKey: string;
}) {
  const start = startOfWeek(month, { weekStartsOn: 1 });
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (__, day) => addDays(start, week * 7 + day)),
  ).filter((days) => days.some((day) => isSameMonth(day, month)));
  const tradesByDate = groupBy(trades, (trade) => trade.trade_date);
  return (
    <div className="-mx-5 overflow-hidden border-y border-border lg:mx-0 lg:rounded-card lg:border">
      <div className={cn(GRID, "text-sm text-muted")}>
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
                outside={!isSameMonth(day, month)}
                today={date === todayKey}
              />
            );
          })}
          <WeekSummary
            trades={summaryTrades}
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
  outside,
  today,
}: {
  date: string;
  trades: Trade[];
  outside: boolean;
  today: boolean;
}) {
  const symbols = [...new Set(trades.map((trade) => trade.instrument.symbol))];
  const chart = trades.find((trade) => trade.images[0]?.signed_url)?.images[0];
  const modes = groupBy(trades, (trade) => trade.journal_mode);
  // A single live trade is the usual case and needs no label.
  const showModes = trades.length > 1 || (trades.length && !modes.has("live"));
  return (
    <Link
      href={`/journal/${date}`}
      // A prefetch would bring no data, at the cost of a request per day.
      prefetch={false}
      className={cn(
        "flex min-h-[72px] min-w-0 flex-col border-border px-1 py-2 text-sm hover:bg-panel focus-visible:-outline-offset-2 lg:px-3 lg:py-2.5 [&:not(:first-child)]:border-l",
        trades.length && "lg:min-h-[162px]",
        outside && "opacity-40",
      )}
    >
      <span className="flex flex-wrap items-center gap-x-1.5 max-lg:justify-center">
        <span
          className={cn(
            "leading-6",
            today
              ? "-my-0.5 grid size-[26px] place-items-center rounded-full bg-primary-solid font-medium text-on-primary lg:-ml-1.5"
              : !trades.length && "text-muted",
          )}
        >
          {format(new Date(`${date}T12:00:00`), "d")}
        </span>
        <span className="hidden min-w-0 truncate text-muted lg:inline">
          {symbols.join(", ")}
        </span>
        {trades.length ? (
          <RValue
            value={trades.reduce(
              (sum, trade) => sum + Number(trade.realized_r ?? 0),
              0,
            )}
            className="max-lg:w-full max-lg:text-center max-lg:text-xs lg:ml-auto"
          />
        ) : null}
      </span>
      {chart ? (
        <span className="mt-2 hidden h-[106px] lg:flex">
          <ChartCanvas image={chart} alt="" sizes="300px" />
        </span>
      ) : null}
      {showModes ? (
        <span className="mt-1 hidden flex-wrap gap-x-2 text-xs lg:flex">
          {[...modes].map(([mode, modeTrades]) => (
            <span key={mode} className={MODE_STYLES[mode]}>
              {modeTrades.length} {JOURNAL_MODES[mode].label.toLowerCase()}
            </span>
          ))}
        </span>
      ) : null}
    </Link>
  );
}

/** Live trades only, whatever the days show. */
function WeekSummary({
  trades,
  first,
  last,
}: {
  trades: Trade[];
  first: string;
  last: string;
}) {
  const live = trades.filter(
    (trade) =>
      trade.journal_mode === "live" &&
      trade.trade_date >= first &&
      trade.trade_date <= last,
  );
  const dailyR = [...groupBy(live, (trade) => trade.trade_date).values()].map(
    (dayTrades) =>
      dayTrades.reduce((sum, trade) => sum + Number(trade.realized_r ?? 0), 0),
  );
  const green = dailyR.filter((value) => value > 0).length;
  return (
    <aside
      className={cn(
        "col-span-7 flex flex-wrap items-baseline gap-x-3 border-border bg-panel px-5 py-2 text-sm text-muted max-lg:border-t lg:col-span-1 lg:block lg:border-l lg:px-[18px] lg:py-2.5",
        !live.length && "max-lg:hidden",
      )}
    >
      {live.length ? (
        <>
          <RValue
            value={dailyR.reduce((sum, value) => sum + value, 0)}
            className="block text-[17px] tracking-[-0.01em]"
          />
          <span className="block">{countLabel(live.length, "trade")}</span>
          <span className="block">
            {green}/{dailyR.length} green days
          </span>
        </>
      ) : (
        "No trades"
      )}
    </aside>
  );
}
