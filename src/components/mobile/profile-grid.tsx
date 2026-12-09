"use client";

import {
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";
import { Settings } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { MobileModeTabs } from "./mode-tabs";
import { useMobileMode } from "./use-mobile-mode";
import { RValue } from "@/components/trades/result";
import { TradeChartImage } from "@/components/trades/trade-chart-image";
import { mobileModeHref, type MobileMode } from "@/lib/trading/mobile";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

export function MobileProfileGrid({
  trades,
  todayKey,
  initialMode,
  email,
}: {
  trades: Trade[];
  todayKey: string;
  initialMode: MobileMode;
  email?: string;
}) {
  const [mode, changeMode] = useMobileMode(initialMode);
  const model = useMemo(() => {
    const visible =
      mode === "all"
        ? trades
        : trades.filter((trade) => trade.journal_mode === mode);
    const grouped = new Map<string, Trade[]>();
    let earliest = todayKey;
    let totalR = 0;
    let wins = 0;
    for (const trade of visible) {
      if (trade.trade_date < earliest) earliest = trade.trade_date;
      const realizedR = Number(trade.realized_r ?? 0);
      totalR += realizedR;
      if (realizedR > 0) wins += 1;
      const day = grouped.get(trade.trade_date);
      if (day) day.push(trade);
      else grouped.set(trade.trade_date, [trade]);
    }
    const months: { key: string; days: string[] }[] = [];
    let cursor = startOfMonth(parseISO(todayKey));
    const earliestMonth = format(
      startOfMonth(parseISO(earliest)),
      "yyyy-MM-dd",
    );
    while (format(cursor, "yyyy-MM-dd") >= earliestMonth) {
      const monthEnd = endOfMonth(cursor);
      const end =
        format(monthEnd, "yyyy-MM-dd") > todayKey
          ? parseISO(todayKey)
          : monthEnd;
      months.push({
        key: format(cursor, "yyyy-MM"),
        days: eachDayOfInterval({ start: cursor, end })
          .reverse()
          .map((day) => format(day, "yyyy-MM-dd")),
      });
      cursor = subMonths(cursor, 1);
    }
    return {
      visible,
      grouped,
      months,
      totalR,
      winRate: visible.length ? Math.round((wins / visible.length) * 100) : 0,
    };
  }, [mode, todayKey, trades]);
  const tradedDays = model.grouped.size;
  const profileInitial = email?.trim().charAt(0).toUpperCase() || "R";

  return (
    <div className="-mx-3 overflow-x-clip sm:-mx-5 lg:mx-auto lg:max-w-3xl">
      <header className="flex items-center justify-between px-4 pb-5 pt-2">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            aria-label="Profile picture"
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-border bg-surface-raised text-xl font-semibold text-primary shadow-inner"
          >
            {profileInitial}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold">Trading Journal</h1>
            <p className="mt-0.5 truncate text-xs text-muted">
              {email ?? "Your trading profile"}
            </p>
          </div>
        </div>
        <Link href="/settings" aria-label="Settings" className="control-square">
          <Settings className="h-4 w-4" />
        </Link>
      </header>
      <div className="px-3">
        <MobileModeTabs value={mode} onChange={changeMode} />
      </div>
      <div className="grid grid-cols-4 px-2 py-5 text-center">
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
      <div className="grid gap-6 border-t border-border/70 pt-4">
        {model.months.map((month) => (
          <section key={month.key} style={{ contentVisibility: "auto" }}>
            <h2 className="mb-2 px-3 text-sm font-semibold capitalize">
              {format(parseISO(`${month.key}-01`), "MMMM yyyy")}
            </h2>
            <div className="grid grid-cols-3 gap-px bg-border/80">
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
                const content = (
                  <>
                    {image?.signed_url ? (
                      <TradeChartImage
                        image={image}
                        alt={`${format(parseISO(date), "d MMMM")} chart`}
                        frameAspect="1:1"
                        sizes="(max-width: 768px) 33vw, 240px"
                        className="rounded-none"
                        interactive={false}
                      />
                    ) : (
                      <div className="aspect-square bg-surface" />
                    )}
                    <span className="absolute left-1.5 top-1.5 rounded-md bg-background/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground backdrop-blur">
                      {format(parseISO(date), "d")}
                    </span>
                    {dayTrades.length ? (
                      <>
                        <span
                          className={cn(
                            "absolute bottom-1.5 right-1.5 rounded-md px-1.5 py-0.5 font-mono text-xs font-bold text-white shadow-sm",
                            dayR > 0
                              ? "bg-emerald-600"
                              : dayR < 0
                                ? "bg-red-600"
                                : "bg-zinc-700",
                          )}
                        >
                          {dayR > 0 ? "+" : ""}
                          {Number(dayR.toFixed(1))}R
                        </span>
                        {dayTrades.length > 1 ? (
                          <span className="absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                            {dayTrades.length}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </>
                );
                return dayTrades.length ? (
                  <Link
                    key={date}
                    href={mobileModeHref(`/journal/${date}`, mode)}
                    aria-label={`${format(parseISO(date), "d MMMM yyyy")}, ${dayTrades.length} trades`}
                    className="relative aspect-square min-w-0 overflow-hidden bg-chart-frame transition-opacity active:opacity-80"
                  >
                    {content}
                  </Link>
                ) : (
                  <div
                    key={date}
                    aria-label={`${format(parseISO(date), "d MMMM yyyy")}, no trades`}
                    className="relative aspect-square min-w-0 overflow-hidden bg-surface"
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
