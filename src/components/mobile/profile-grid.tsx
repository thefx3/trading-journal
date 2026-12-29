"use client";

import { format, parseISO } from "date-fns";
import Link from "next/link";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import { PageHeader } from "@/components/layout/page";
import { RValue } from "@/components/trades/result";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/message";
import { Stat } from "@/components/ui/stat";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { groupBy } from "@/lib/group-by";
import { outcomeOf } from "@/lib/trading/charts";
import { countLabel, formatR } from "@/lib/trading/format";
import {
  filterByMode,
  MOBILE_MODE,
  mobileModeHref,
  noTradeLabel,
  type ModeFilter,
} from "@/lib/trading/mode-filter";
import { buildProfileMonths } from "@/lib/trading/profile";
import type { Trade } from "@/types/database";

/** Every day as a 3:4 post, always three per row. */
export function MobileProfileGrid({
  trades,
  todayKey,
  hideEmptyDays,
}: {
  trades: Trade[];
  todayKey: string;
  hideEmptyDays: boolean;
}) {
  const [mode] = useModeFilter(MOBILE_MODE);
  const visible = filterByMode(trades, mode);
  const tradesByDate = groupBy(visible, (trade) => trade.trade_date);
  const months = buildProfileMonths(
    tradesByDate.keys(),
    todayKey,
    hideEmptyDays,
  );
  const totalR = visible.reduce(
    (sum, trade) => sum + Number(trade.realized_r ?? 0),
    0,
  );
  const wins = visible.filter(
    (trade) => Number(trade.realized_r ?? 0) > 0,
  ).length;
  const winRate = visible.length
    ? Math.round((wins / visible.length) * 100)
    : 0;

  return (
    <div className="pt-4 lg:mx-5 lg:max-w-3xl lg:pt-6">
      <div className="px-5">
        <PageHeader
          title="Profile"
          meta={<ModeFilterSelect fallback={MOBILE_MODE} />}
          actions={
            <Button asChild>
              <Link href="/settings">Settings</Link>
            </Button>
          }
        />
      </div>
      <dl className="flex justify-between px-5 pb-5 pt-3">
        <Stat label="win rate">{winRate}%</Stat>
        <Stat label="total">
          <RValue value={totalR} />
        </Stat>
        <Stat label="trades">{visible.length}</Stat>
        <Stat label="days">{tradesByDate.size}</Stat>
      </dl>
      {hideEmptyDays && !months.length ? (
        <EmptyState>{noTradeLabel(mode)} yet</EmptyState>
      ) : null}
      {months.map((month) => (
        <section key={month.key} style={{ contentVisibility: "auto" }}>
          <h2 className="px-5 pb-2 pt-3 text-sm font-medium text-muted">
            {format(parseISO(`${month.key}-01`), "MMMM yyyy")}
          </h2>
          <div className="grid grid-cols-3 border-t border-border">
            {month.days.map((date) => (
              <ProfileDay
                key={date}
                date={date}
                trades={tradesByDate.get(date) ?? []}
                mode={mode}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function DateBadge({ date }: { date: string }) {
  return (
    <span className="outcome-badge grid h-[22px] min-w-6 place-items-center justify-self-start rounded-md px-1 text-[13px] font-medium">
      {format(parseISO(date), "d")}
    </span>
  );
}

function ProfileDay({
  date,
  trades,
  mode,
}: {
  date: string;
  trades: Trade[];
  mode: ModeFilter;
}) {
  const fullDate = format(parseISO(date), "d MMMM yyyy");
  const frame =
    "flex aspect-[3/4] min-w-0 flex-col overflow-hidden border-b border-border [&:not(:nth-child(3n))]:border-r";
  const first = trades
    .toSorted((a, b) => a.created_at.localeCompare(b.created_at))
    .at(0);
  if (!first)
    return (
      <div
        role="img"
        aria-label={`${fullDate}, no trades`}
        className={`${frame} items-start p-[5px] text-muted`}
      >
        <DateBadge date={date} />
      </div>
    );
  const dayR = trades.reduce(
    (sum, trade) => sum + Number(trade.realized_r ?? 0),
    0,
  );
  const symbol = first.instrument.symbol;
  const chart = first.images[0];
  return (
    <Link
      href={mobileModeHref(`/journal/${date}`, mode)}
      // As in the calendar: no data to load ahead.
      prefetch={false}
      aria-label={`${fullDate}, ${symbol}, ${formatR(dayR)}, ${countLabel(trades.length, "trade")}`}
      data-outcome={outcomeOf(Number(dayR.toFixed(1)))}
      className={`${frame} focus-visible:-outline-offset-2`}
    >
      <span className="outcome-band grid h-8 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1 px-[5px] text-[13px] tracking-[-0.01em]">
        <DateBadge date={date} />
        <span className="truncate font-medium">{symbol}</span>
        <RValue value={dayR} className="justify-self-end" />
      </span>
      <span className="flex min-h-0 flex-1 p-[7px]">
        {chart?.signed_url ? (
          <ChartCanvas
            image={chart}
            alt=""
            sizes="(max-width: 768px) 50vw, 384px"
          />
        ) : null}
      </span>
      {trades.length > 1 ? (
        <span className="pb-1.5 text-center text-xs text-muted">
          {countLabel(trades.length, "trade")}
        </span>
      ) : null}
    </Link>
  );
}
