"use client";

import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { loadOlderMobileFeed } from "@/app/actions/mobile-feed";
import { MobileModeTabs } from "./mode-tabs";
import { MobileTradeCard } from "./trade-card";
import { useMobileMode } from "./use-mobile-mode";
import { MobileWeekTimeline } from "./week-timeline";
import { RValue } from "@/components/trades/result";
import { mobileModeHref, type MobileMode } from "@/lib/trading/mobile";
import type { Trade } from "@/types/database";

function mergeTrades(current: Trade[], incoming: Trade[]) {
  const byId = new Map(current.map((trade) => [trade.id, trade]));
  for (const trade of incoming) byId.set(trade.id, trade);
  return [...byId.values()].toSorted(
    (a, b) =>
      b.trade_date.localeCompare(a.trade_date) ||
      b.created_at.localeCompare(a.created_at),
  );
}

export function MobileHomeFeed({
  initialTrades,
  currentWeekStart,
  initialOldestWeekStart,
  initialHasMore,
  initialMode,
}: {
  initialTrades: Trade[];
  currentWeekStart: string;
  initialOldestWeekStart: string;
  initialHasMore: boolean;
  initialMode: MobileMode;
}) {
  const [mode, changeMode] = useMobileMode(initialMode);
  const [trades, setTrades] = useState(initialTrades);
  const [oldestWeekStart, setOldestWeekStart] = useState(
    initialOldestWeekStart,
  );
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [retryToken, setRetryToken] = useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const [activeDate, setActiveDate] = useState(
    initialTrades[0]?.trade_date ?? currentWeekStart,
  );

  const visibleTrades = useMemo(
    () =>
      mode === "all"
        ? trades
        : trades.filter((trade) => trade.journal_mode === mode),
    [mode, trades],
  );
  const weekStarts = useMemo(() => {
    const result: string[] = [];
    let cursor = parseISO(currentWeekStart);
    const oldest = parseISO(oldestWeekStart);
    while (cursor >= oldest) {
      result.push(format(cursor, "yyyy-MM-dd"));
      cursor = addDays(cursor, -7);
    }
    return result;
  }, [currentWeekStart, oldestWeekStart]);
  const tradesByWeek = useMemo(() => {
    const grouped = new Map<string, Trade[]>();
    for (const trade of visibleTrades) {
      const key = format(
        startOfWeek(parseISO(trade.trade_date), { weekStartsOn: 1 }),
        "yyyy-MM-dd",
      );
      const week = grouped.get(key);
      if (week) week.push(trade);
      else grouped.set(key, [trade]);
    }
    return grouped;
  }, [visibleTrades]);
  const activeWeekStart = format(
    startOfWeek(parseISO(activeDate), { weekStartsOn: 1 }),
    "yyyy-MM-dd",
  );

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          !entries.some((entry) => entry.isIntersecting) ||
          loadingRef.current
        )
          return;
        loadingRef.current = true;
        setLoading(true);
        setError(undefined);
        loadOlderMobileFeed(oldestWeekStart)
          .then((page) => {
            setTrades((current) => mergeTrades(current, page.trades));
            setOldestWeekStart(page.nextBefore);
            setHasMore(page.hasMore);
          })
          .catch((reason: unknown) =>
            setError(
              reason instanceof Error
                ? reason.message
                : "Older trades could not be loaded.",
            ),
          )
          .finally(() => {
            loadingRef.current = false;
            setLoading(false);
          });
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, oldestWeekStart, retryToken]);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const daySections = Array.from(
      feed.querySelectorAll<HTMLElement>("[data-mobile-feed-date]"),
    );
    if (!daySections.length) return;
    let frame = 0;
    const updateActiveDate = () => {
      frame = 0;
      const anchor = 132;
      const atFeedEnd =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      const activeSection = atFeedEnd
        ? daySections.at(-1)!
        : (daySections.reduce<HTMLElement | undefined>((current, section) => {
            return section.getBoundingClientRect().top <= anchor
              ? section
              : current;
          }, undefined) ?? daySections[0]!);
      const date = activeSection.dataset.mobileFeedDate;
      if (date) setActiveDate((current) => (current === date ? current : date));
    };
    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateActiveDate);
    };
    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(feed);
    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [mode, oldestWeekStart, visibleTrades.length]);

  return (
    <div className="-mx-3 sm:mx-auto sm:max-w-2xl">
      <div className="px-3 pb-3 pt-1">
        <MobileModeTabs value={mode} onChange={changeMode} />
      </div>
      <div className="sticky top-14 z-20">
        <MobileWeekTimeline
          weekStart={activeWeekStart}
          activeDate={activeDate}
        />
      </div>
      <div ref={feedRef} className="grid gap-10 pb-4 pt-4 sm:px-0">
        {weekStarts.map((weekStart, weekIndex) => {
          const weekEnd = format(addDays(parseISO(weekStart), 6), "yyyy-MM-dd");
          const weekTrades = tradesByWeek.get(weekStart) ?? [];
          if (weekIndex > 0 && !weekTrades.length) return null;
          const weekR = weekTrades.reduce(
            (sum, trade) => sum + Number(trade.realized_r ?? 0),
            0,
          );
          const dayGroups = new Map<string, Trade[]>();
          for (const trade of weekTrades) {
            const day = dayGroups.get(trade.trade_date);
            if (day) day.push(trade);
            else dayGroups.set(trade.trade_date, [trade]);
          }
          return (
            <section key={weekStart} className="min-w-0">
              <header className="mb-4 flex items-center justify-between border-y border-border/70 bg-surface-raised/55 px-4 py-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                    {weekIndex === 0 ? "This week" : "Week"}
                  </p>
                  <h2 className="mt-1 text-sm font-medium text-secondary">
                    {format(parseISO(weekStart), "d MMM")} —{" "}
                    {format(parseISO(weekEnd), "d MMM yyyy")}
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <RValue value={weekR} className="text-xl font-semibold" />
                  <span className="h-7 w-px bg-border" />
                  <p className="text-[11px] leading-4 text-muted">
                    {weekTrades.length} trade
                    {weekTrades.length === 1 ? "" : "s"}
                  </p>
                </div>
              </header>
              {weekTrades.length ? (
                <div className="grid gap-5">
                  {[...dayGroups.entries()]
                    .toSorted(([a], [b]) => b.localeCompare(a))
                    .map(([date, dayTrades]) => (
                      <div key={date} data-mobile-feed-date={date}>
                        <LinkDayHeader
                          date={date}
                          mode={mode}
                          count={dayTrades.length}
                        />
                        <div className="grid gap-3">
                          {dayTrades.map((trade) => (
                            <MobileTradeCard
                              key={trade.id}
                              trade={trade}
                              href={mobileModeHref(`/journal/${date}`, mode)}
                              footerLabel={`View the day · ${dayTrades.length} trade${dayTrades.length === 1 ? "" : "s"}`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="mx-3 grid min-h-32 place-items-center rounded-xl border border-dashed border-border text-sm text-muted">
                  No {mode === "all" ? "" : `${mode} `}trades this week
                </div>
              )}
            </section>
          );
        })}
      </div>
      <div ref={sentinelRef} className="grid min-h-20 place-items-center px-3">
        {loading ? (
          <span className="text-sm text-muted">Loading older weeks…</span>
        ) : error ? (
          <button
            type="button"
            onClick={() => {
              setError(undefined);
              setRetryToken((value) => value + 1);
            }}
            className="text-sm font-medium text-negative"
          >
            {error} Tap to retry.
          </button>
        ) : hasMore ? (
          <span className="text-xs text-subtle">Older weeks</span>
        ) : (
          <span className="text-xs text-subtle">Beginning of your journal</span>
        )}
      </div>
    </div>
  );
}

function LinkDayHeader({
  date,
  mode,
  count,
}: {
  date: string;
  mode: MobileMode;
  count: number;
}) {
  return (
    <Link
      href={mobileModeHref(`/journal/${date}`, mode)}
      className="mb-2 flex items-center justify-between px-3 text-xs"
    >
      <strong>{format(parseISO(date), "EEEE d MMMM")}</strong>
      <span className="text-muted">
        {count} trade{count === 1 ? "" : "s"}
      </span>
    </Link>
  );
}
