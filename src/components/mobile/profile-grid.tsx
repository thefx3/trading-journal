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
import { useMemo, useState } from "react";
import { MobileModeTabs, type MobileMode } from "./mode-tabs";
import { RValue } from "@/components/trades/result";
import { TradeChartImage } from "@/components/trades/trade-chart-image";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

function hrefForDay(date: string, mode: MobileMode) {
  return mode === "live" ? `/journal/${date}` : `/journal/${date}?mode=${mode}`;
}

export function MobileProfileGrid({
  trades,
  todayKey,
  initialMode,
}: {
  trades: Trade[];
  todayKey: string;
  initialMode: MobileMode;
}) {
  const [mode, setMode] = useState(initialMode);
  const model = useMemo(() => {
    const visible =
      mode === "all"
        ? trades
        : trades.filter((trade) => trade.journal_mode === mode);
    const grouped = new Map<string, Trade[]>();
    for (const trade of visible) {
      const day = grouped.get(trade.trade_date);
      if (day) day.push(trade);
      else grouped.set(trade.trade_date, [trade]);
    }
    const earliest = visible.at(-1)?.trade_date ?? todayKey;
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
    return { visible, grouped, months };
  }, [mode, todayKey, trades]);
  const totalR = model.visible.reduce(
    (sum, trade) => sum + Number(trade.realized_r ?? 0),
    0,
  );
  const tradedDays = model.grouped.size;

  function changeMode(nextMode: MobileMode) {
    setMode(nextMode);
    const url = new URL(window.location.href);
    if (nextMode === "live") url.searchParams.delete("mode");
    else url.searchParams.set("mode", nextMode);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <p className="section-kicker text-primary">Trading profile</p>
          <h1 className="mt-1 text-xl font-semibold">Your journal</h1>
        </div>
        <Link href="/settings" aria-label="Settings" className="control-square">
          <Settings className="h-4 w-4" />
        </Link>
      </header>
      <MobileModeTabs value={mode} onChange={changeMode} />
      <div className="my-5 grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-surface py-3 text-center">
        <div>
          <RValue value={totalR} className="text-base font-semibold" />
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            R total
          </p>
        </div>
        <div>
          <strong className="font-mono text-base">
            {model.visible.length}
          </strong>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            Trades
          </p>
        </div>
        <div>
          <strong className="font-mono text-base">{tradedDays}</strong>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
            Days
          </p>
        </div>
      </div>
      <div className="grid gap-7">
        {model.months.map((month) => (
          <section key={month.key} style={{ contentVisibility: "auto" }}>
            <h2 className="mb-2 text-sm font-semibold">
              {format(parseISO(`${month.key}-01`), "MMMM yyyy")}
            </h2>
            <div className="grid grid-cols-3 gap-0.5">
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
                      <div className="aspect-square bg-control/45" />
                    )}
                    <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {format(parseISO(date), "d")}
                    </span>
                    {dayTrades.length ? (
                      <>
                        <span
                          className={cn(
                            "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-1.5 pb-1.5 pt-5 text-right font-mono text-xs font-bold",
                            dayR > 0
                              ? "text-emerald-300"
                              : dayR < 0
                                ? "text-red-300"
                                : "text-white",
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
                    href={hrefForDay(date, mode)}
                    aria-label={`${format(parseISO(date), "d MMMM yyyy")}, ${dayTrades.length} trades`}
                    className="relative aspect-square min-w-0 overflow-hidden bg-chart-frame"
                  >
                    {content}
                  </Link>
                ) : (
                  <div
                    key={date}
                    aria-label={`${format(parseISO(date), "d MMMM yyyy")}, no trades`}
                    className="relative aspect-square min-w-0 overflow-hidden border border-background bg-control/30"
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
