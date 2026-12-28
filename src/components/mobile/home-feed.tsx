"use client";

import { format, isSameYear, parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { loadOlderMobileFeed } from "@/app/actions/feed";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import { MobileTradePost } from "@/components/mobile/trade-post";
import { MobileWeekStrip } from "@/components/mobile/week-strip";
import { RValue } from "@/components/trades/result";
import { useModeFilter } from "@/hooks/use-mode-filter";
import type { MonthlyR } from "@/lib/trading/metrics";
import {
  filterByMode,
  MOBILE_MODE,
  mobileModeHref,
  noTradeLabel,
  type ModeFilter,
} from "@/lib/trading/mode-filter";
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

function monthTotal(monthlyR: MonthlyR, date: string, mode: ModeFilter) {
  const month = monthlyR[date.slice(0, 7)];
  if (!month) return 0;
  return mode === "all"
    ? month.live + month.study + month.practice
    : month[mode];
}

/** One trade per screen, latest first. The header follows the scroll. */
export function MobileHomeFeed({
  initialTrades,
  initialOldestWeekStart,
  initialHasMore,
  monthlyR,
  todayKey,
}: {
  initialTrades: Trade[];
  initialOldestWeekStart: string;
  initialHasMore: boolean;
  monthlyR: MonthlyR;
  todayKey: string;
}) {
  const [mode] = useModeFilter(MOBILE_MODE);
  const [trades, setTrades] = useState(initialTrades);
  const [oldestWeekStart, setOldestWeekStart] = useState(
    initialOldestWeekStart,
  );
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [error, setError] = useState<string>();
  const [retryToken, setRetryToken] = useState(0);
  const [activeId, setActiveId] = useState<string>();
  const feedRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const visible = filterByMode(trades, mode);
  const active = visible.find((trade) => trade.id === activeId) ?? visible[0];
  const activeDate = active?.trade_date ?? todayKey;
  const dailyR = new Map<string, number>();
  for (const { trade_date, realized_r } of visible)
    dailyR.set(
      trade_date,
      (dailyR.get(trade_date) ?? 0) + Number(realized_r ?? 0),
    );

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          loadingRef.current ||
          !entries.some((entry) => entry.isIntersecting)
        )
          return;
        loadingRef.current = true;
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
          });
      },
      // Two trades ahead of the last one.
      { root: feedRef.current, rootMargin: "200% 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, mode, oldestWeekStart, retryToken]);

  function syncActive(feed: HTMLDivElement) {
    const index = Math.min(
      Math.round(feed.scrollTop / Math.max(feed.clientHeight, 1)),
      visible.length - 1,
    );
    if (visible[index]) setActiveId(visible[index].id);
  }

  function scrollToDate(date: string) {
    const feed = feedRef.current;
    const index = visible.findIndex((trade) => trade.trade_date === date);
    if (!feed || index < 0) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    feed.scrollTo({
      top: index * feed.clientHeight,
      behavior: calm ? "auto" : "smooth",
    });
  }

  const month = parseISO(activeDate);
  return (
    <div className="flex h-[calc(100dvh-var(--mobile-nav)-env(safe-area-inset-bottom)-env(safe-area-inset-top))] flex-col">
      <header className="shrink-0 border-b border-border px-4 pb-3.5 pt-3">
        <div className="mb-3 flex h-11 items-center gap-3 px-1">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            {format(
              month,
              isSameYear(month, parseISO(todayKey)) ? "MMMM" : "MMMM yyyy",
            )}
          </h1>
          <ModeFilterSelect fallback={MOBILE_MODE} />
          <RValue
            value={monthTotal(monthlyR, activeDate, mode)}
            className="ml-auto text-[17px]"
          />
        </div>
        <MobileWeekStrip
          activeDate={activeDate}
          dailyR={dailyR}
          onSelect={scrollToDate}
        />
      </header>
      <div
        key={mode}
        ref={feedRef}
        tabIndex={0}
        role="region"
        aria-label="Trades, one per screen"
        onScroll={(event) => syncActive(event.currentTarget)}
        className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none]"
      >
        {visible.map((trade, index) => (
          <div key={trade.id} className="h-full snap-start snap-always">
            <MobileTradePost
              trade={trade}
              href={mobileModeHref(`/journal/${trade.trade_date}`, mode)}
              priority={index === 0}
            />
          </div>
        ))}
        <div
          ref={sentinelRef}
          className={
            visible.length
              ? "grid h-14 snap-end place-items-center text-sm text-muted"
              : "grid h-full place-items-center text-[17px] text-muted"
          }
        >
          {error ? (
            <button
              type="button"
              onClick={() => {
                setError(undefined);
                setRetryToken((value) => value + 1);
              }}
              className="px-5 text-negative"
            >
              {error} Tap to retry.
            </button>
          ) : hasMore ? (
            "Loading older trades…"
          ) : visible.length ? (
            "Beginning of your journal"
          ) : (
            `${noTradeLabel(mode)} yet`
          )}
        </div>
      </div>
    </div>
  );
}
