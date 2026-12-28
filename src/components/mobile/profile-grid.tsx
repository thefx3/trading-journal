"use client";

import { format, parseISO } from "date-fns";
import { Settings } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { MobileModeTabs } from "./mode-tabs";
import { useMobileMode } from "./use-mobile-mode";
import { RValue } from "@/components/trades/result";
import { ChartCanvas } from "@/components/trades/chart-shot";
import { outcomeOf, timeframeLabel } from "@/lib/trading/charts";
import { mobileModeHref, type MobileMode } from "@/lib/trading/mobile";
import { buildProfileMonths } from "@/lib/trading/profile";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

export function MobileProfileGrid({
  trades,
  todayKey,
  initialMode,
  email,
  compact,
}: {
  trades: Trade[];
  todayKey: string;
  initialMode: MobileMode;
  email?: string;
  compact: boolean;
}) {
  const [mode, changeMode] = useMobileMode(initialMode);
  const model = useMemo(() => {
    const visible =
      mode === "all"
        ? trades
        : trades.filter((trade) => trade.journal_mode === mode);
    const grouped = new Map<string, Trade[]>();
    let totalR = 0;
    let wins = 0;
    for (const trade of visible) {
      const realizedR = Number(trade.realized_r ?? 0);
      totalR += realizedR;
      if (realizedR > 0) wins += 1;
      const day = grouped.get(trade.trade_date);
      if (day) day.push(trade);
      else grouped.set(trade.trade_date, [trade]);
    }
    const months = buildProfileMonths(grouped.keys(), todayKey, compact);
    return {
      visible,
      grouped,
      months,
      totalR,
      winRate: visible.length ? Math.round((wins / visible.length) * 100) : 0,
    };
  }, [compact, mode, todayKey, trades]);
  const tradedDays = model.grouped.size;
  const profileInitial = email?.trim().charAt(0).toUpperCase() || "R";

  return (
    <div className="-mx-3 overflow-x-clip sm:-mx-5 lg:mx-auto lg:max-w-3xl">
      <header className="flex items-center justify-between px-4 pb-5 pt-2">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            role="img"
            aria-label="Profile picture"
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-border bg-background text-xl font-semibold text-primary"
          >
            {profileInitial}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-medium text-secondary">
              {email ?? "Your trading profile"}
            </h1>
          </div>
        </div>
        <Link href="/settings" aria-label="Settings" className="control-square">
          <Settings className="h-4 w-4" />
        </Link>
      </header>
      <div className="px-3">
        <MobileModeTabs value={mode} onChange={changeMode} />
      </div>
      <div className="grid grid-cols-4 divide-x divide-border border-b border-border px-2 py-5 text-center">
        <div>
          <strong className="font-mono text-base tabular-nums">
            {model.winRate}%
          </strong>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            Win rate
          </p>
        </div>
        <div>
          <RValue value={model.totalR} className="text-base font-semibold" />
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            R total
          </p>
        </div>
        <div>
          <strong className="font-mono text-base tabular-nums">
            {model.visible.length}
          </strong>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            Trades
          </p>
        </div>
        <div>
          <strong className="font-mono text-base tabular-nums">
            {tradedDays}
          </strong>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            Days
          </p>
        </div>
      </div>
      <div className="grid gap-6 pt-4">
        {compact && !model.months.length ? (
          <div className="grid min-h-44 place-items-center px-6 text-center text-sm text-muted">
            No traded days in this view.
          </div>
        ) : null}
        {model.months.map((month) => (
          <section key={month.key} style={{ contentVisibility: "auto" }}>
            <h2 className="mb-2 px-3 text-sm font-semibold capitalize">
              {format(parseISO(`${month.key}-01`), "MMMM yyyy")}
            </h2>
            <div
              className={cn(
                "grid auto-rows-[132px] grid-cols-3 gap-px border-y border-border sm:auto-rows-[220px]",
                compact ? "bg-background" : "bg-border",
              )}
            >
              {month.days.map((date) => {
                const dayTrades = model.grouped.get(date) ?? [];
                const ordered = dayTrades.toSorted((a, b) =>
                  a.created_at.localeCompare(b.created_at),
                );
                const firstTrade = ordered[0];
                const image = firstTrade?.images[0];
                const dayR = dayTrades.reduce(
                  (sum, trade) => sum + Number(trade.realized_r ?? 0),
                  0,
                );
                const day = format(parseISO(date), "d");
                const fullDate = format(parseISO(date), "d MMMM yyyy");
                if (!firstTrade)
                  return (
                    <div
                      key={date}
                      aria-label={`${fullDate}, no trades`}
                      className="min-w-0 bg-background px-2.5 py-[9px] font-mono text-xs font-medium text-muted"
                    >
                      {day}
                    </div>
                  );
                const timeframe = image ? timeframeLabel(image.timeframe) : "";
                const symbol = firstTrade.instrument.symbol;
                const result = `${dayR > 0 ? "+" : ""}${Number(dayR.toFixed(1))}R`;
                return (
                  <Link
                    key={date}
                    href={mobileModeHref(`/journal/${date}`, mode)}
                    aria-label={`${fullDate}, ${[symbol, timeframe].filter(Boolean).join(" ")}, ${result}, ${dayTrades.length} trade${dayTrades.length === 1 ? "" : "s"}`}
                    className={cn(
                      "flex min-w-0 flex-col overflow-hidden bg-surface-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:bg-control-hover",
                      compact && "ring-1 ring-inset ring-border",
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-1 px-2.5 pt-[9px] text-xs">
                      <span className="font-mono font-bold">{day}</span>
                      <span className="truncate font-medium text-muted">
                        {symbol}
                        {dayTrades.length > 1 ? (
                          <span className="ml-1 font-bold text-primary">
                            +{dayTrades.length - 1}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="flex min-h-0 flex-1 px-2 py-[5px]">
                      {image?.signed_url ? (
                        <ChartCanvas
                          image={image}
                          alt=""
                          sizes="(max-width: 768px) 33vw, 240px"
                        />
                      ) : null}
                    </span>
                    <span
                      data-outcome={outcomeOf(Number(dayR.toFixed(1)))}
                      className="outcome flex h-[26px] shrink-0 items-center justify-between px-2.5 font-mono text-xs font-medium"
                    >
                      <span>{timeframe}</span>
                      <b className="text-[13px] font-bold">{result}</b>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
