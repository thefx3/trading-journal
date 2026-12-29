"use client";

import { format, isSameYear, parseISO } from "date-fns";
import { useEffect, useEffectEvent, useState } from "react";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import { PageHeader } from "@/components/layout/page";
import { MobileTradePost } from "@/components/mobile/trade-post";
import { MobileWeekStrip } from "@/components/mobile/week-strip";
import { RValue } from "@/components/trades/result";
import { useLatestTradeRequest } from "@/hooks/use-latest-trade-request";
import { useLoadedTrades } from "@/hooks/use-loaded-trades";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { useSnapScroll } from "@/hooks/use-snap-scroll";
import { weekStart } from "@/lib/trading/date";
import type { MonthlyR } from "@/lib/trading/metrics";
import {
  filterByMode,
  MOBILE_MODE,
  mobileModeHref,
  noTradeLabel,
  type ModeFilter,
} from "@/lib/trading/mode-filter";
import type { Trade } from "@/types/database";

/** Trades whose charts load around the one on screen. */
const TRADES_BEFORE = 2;
const TRADES_AFTER = 4;
/** Trades drawn around the one on screen; the others keep their place. */
const TRADES_DRAWN = 6;

function monthTotal(monthlyR: MonthlyR, date: string, mode: ModeFilter) {
  const month = monthlyR[date.slice(0, 7)];
  if (!month) return 0;
  return mode === "all"
    ? month.live + month.study + month.practice
    : month[mode];
}

/**
 * One trade per screen, latest first. The feed and the week strip follow each
 * other. `trades` have no chart URL: every day can be reached at once, and the
 * charts load when the feed comes near them.
 */
export function MobileHomeFeed({
  trades,
  initialLoaded,
  monthlyR,
  todayKey,
}: {
  trades: Trade[];
  initialLoaded: Trade[];
  monthlyR: MonthlyR;
  todayKey: string;
}) {
  const [mode] = useModeFilter(MOBILE_MODE);
  const charts = useLoadedTrades(initialLoaded);
  return (
    // Each mode opens on its latest trade.
    <ModeFeed
      key={mode}
      mode={mode}
      visible={filterByMode(trades, mode)}
      charts={charts}
      monthlyR={monthlyR}
      todayKey={todayKey}
    />
  );
}

function ModeFeed({
  mode,
  visible,
  charts: { loaded, failed, load },
  monthlyR,
  todayKey,
}: {
  mode: ModeFilter;
  /** The trades of this mode, latest first. */
  visible: Trade[];
  charts: ReturnType<typeof useLoadedTrades>;
  monthlyR: MonthlyR;
  todayKey: string;
}) {
  const [activeId, setActiveId] = useState<string>();
  const activeIndex = Math.max(
    visible.findIndex((trade) => trade.id === activeId),
    0,
  );
  const activeDate = visible[activeIndex]?.trade_date ?? todayKey;
  const dailyR = new Map<string, number>();
  for (const { trade_date, realized_r } of visible)
    dailyR.set(
      trade_date,
      (dailyR.get(trade_date) ?? 0) + Number(realized_r ?? 0),
    );
  // Weeks without a trade are skipped, as in the desktop journal.
  const weeks = [...new Set([...dailyR.keys()].map(weekStart))];
  if (!weeks.length) weeks.push(weekStart(todayKey));
  const activeWeek = weeks.indexOf(weekStart(activeDate));

  const showPage = (index: number) => setActiveId(visible[index]?.id);
  const {
    ref: feedRef,
    handlers: feedHandlers,
    goTo: scrollFeed,
    currentPage: feedPage,
  } = useSnapScroll("y", showPage);

  function goToTrade(index: number) {
    if (index < 0) return;
    showPage(index);
    scrollFeed(index);
  }

  /** The latest trade of a week. */
  const firstOfWeek = (week: number) =>
    visible.findIndex((trade) => weekStart(trade.trade_date) === weeks[week]);

  const {
    ref: stripRef,
    handlers: stripHandlers,
    goTo: scrollStrip,
    isBusy: isStripBusy,
  } = useSnapScroll(
    "x",
    // The title and the days follow the finger, the feed comes when it stops.
    (week) => {
      if (week !== activeWeek) showPage(firstOfWeek(week));
    },
    (week) => {
      const read = feedPage();
      const readTrade = visible[read];
      // Swiped away and back: keep the trade that was being read.
      goToTrade(
        readTrade && weekStart(readTrade.trade_date) === weeks[week]
          ? read
          : firstOfWeek(week),
      );
    },
  );

  const followFeed = useEffectEvent(() => {
    if (!isStripBusy()) scrollStrip(activeWeek);
  });
  useEffect(() => followFeed(), [activeWeek]);

  useLatestTradeRequest(() => goToTrade(0));

  // Once the feed settles, load the charts around.
  const settle = useEffectEvent(() => {
    // The view is also mounted, but hidden, on large screens.
    if (!feedRef.current?.clientHeight) return;
    void load(
      visible
        .slice(
          Math.max(0, activeIndex - TRADES_BEFORE),
          activeIndex + TRADES_AFTER + 1,
        )
        .map((trade) => trade.id),
    );
  });
  useEffect(() => {
    const timer = setTimeout(settle, 150);
    return () => clearTimeout(timer);
  }, [activeIndex]);

  const month = parseISO(activeDate);
  return (
    <div className="flex h-[calc(100dvh-var(--mobile-nav)-env(safe-area-inset-bottom)-env(safe-area-inset-top))] flex-col">
      <div className="shrink-0 border-b border-border px-5 pb-3.5 pt-4">
        <PageHeader
          title={format(
            month,
            isSameYear(month, parseISO(todayKey)) ? "MMMM" : "MMM yyyy",
          )}
          meta={<ModeFilterSelect fallback={MOBILE_MODE} />}
          actions={
            <RValue
              value={monthTotal(monthlyR, activeDate, mode)}
              className="text-[17px]"
            />
          }
        />
        <div className="mt-3">
          <MobileWeekStrip
            weeks={weeks}
            activeWeek={activeWeek}
            activeDate={activeDate}
            dailyR={dailyR}
            scroll={{ ref: stripRef, handlers: stripHandlers }}
            onSelect={(date) =>
              goToTrade(visible.findIndex((trade) => trade.trade_date === date))
            }
          />
        </div>
      </div>
      <div
        ref={feedRef}
        {...feedHandlers}
        tabIndex={0}
        role="region"
        aria-label="Trades, one per screen"
        className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none]"
      >
        {visible.map((summary, index) => {
          const trade = loaded.get(summary.id);
          return (
            <div key={summary.id} className="h-full snap-start snap-always">
              {trade || Math.abs(index - activeIndex) <= TRADES_DRAWN ? (
                <MobileTradePost
                  trade={trade ?? summary}
                  href={mobileModeHref(`/journal/${summary.trade_date}`, mode)}
                  priority={index === 0}
                  loading={!trade}
                  onRetry={failed ? () => void load([summary.id]) : undefined}
                />
              ) : null}
            </div>
          );
        })}
        <p
          className={
            visible.length
              ? "grid h-14 snap-end place-items-center text-sm text-muted"
              : "grid h-full place-items-center text-[17px] text-muted"
          }
        >
          {visible.length
            ? "Beginning of your journal"
            : `${noTradeLabel(mode)} yet`}
        </p>
      </div>
    </div>
  );
}
