"use client";

import { format, isSameYear, parseISO } from "date-fns";
import Link from "next/link";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { TradeCharts } from "@/components/charts/trade-charts";
import { WeekPanel } from "@/components/journal/week-panel";
import {
  readTradeFilters,
  TradeFilterControls,
} from "@/components/trades/trade-filter-controls";
import { TradeHeading } from "@/components/trades/trade-heading";
import { RValue } from "@/components/trades/result";
import { EmptyState } from "@/components/ui/message";
import { TextPopover } from "@/components/ui/text-popover";
import { useLoadedTrades } from "@/hooks/use-loaded-trades";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { useUrlQuery } from "@/hooks/use-url-query";
import { groupBy } from "@/lib/group-by";
import { filterTrades } from "@/lib/trading/filters";
import { countLabel } from "@/lib/trading/format";
import { calculateMetrics } from "@/lib/trading/metrics";
import {
  DESKTOP_MODE,
  filterByMode,
  noTradeLabel,
} from "@/lib/trading/mode-filter";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

/** Days whose charts load ahead of the one being read. */
const DAYS_BEFORE = 3;
const DAYS_AFTER = 1;
const NO_TRADE: Trade[] = [];

/**
 * Desktop journal: every traded day in one feed, oldest first, like the week on
 * the left. It opens on the latest day, at the bottom. `trades` have no chart URL: each one keeps
 * its final height, and its charts load when the feed comes near it.
 */
export function JournalView({
  trades,
  initialLoaded,
  todayKey,
}: {
  trades: Trade[];
  initialLoaded: Trade[];
  todayKey: string;
}) {
  const { params, update } = useUrlQuery();
  const [mode] = useModeFilter(DESKTOP_MODE);
  const filters = readTradeFilters(params);
  const filterCount = Object.keys(filters).length;
  const filterKey = JSON.stringify([mode, filters]);
  const { loaded, failed, load } = useLoadedTrades(initialLoaded);

  const visible = filterTrades(trades, { ...filters, mode }).toReversed();
  const tradesByDate = groupBy(visible, (trade) => trade.trade_date);
  // Daily statistics count live trades only, whatever the filters.
  const liveByDate = groupBy(
    mode === "all" || mode === "live" ? filterByMode(trades, "live") : [],
    (trade) => trade.trade_date,
  );
  const days = [...tradesByDate.keys()];
  const latestDay = days.at(-1);
  const nearestDay = (date: string) =>
    days.findLast((day) => day <= date) ?? days[0];

  const dateParam = params.get("date");
  const [readDate, setReadDate] = useState(dateParam);
  const [placed, setPlaced] = useState(false);
  const activeDate =
    (readDate ? nearestDay(readDate) : undefined) ?? latestDay ?? todayKey;
  const activeIndex = days.indexOf(activeDate);
  const feedRef = useRef<HTMLDivElement>(null);
  /** The day written in the URL by the feed itself. */
  const writtenDate = useRef(dateParam);
  const placedFilters = useRef<string>(null);

  function scrollToDay(date: string, behavior: ScrollBehavior = "auto") {
    const day = nearestDay(date);
    const section = feedRef.current?.children[day ? days.indexOf(day) : 0];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section?.scrollIntoView({ behavior: calm ? "auto" : behavior });
  }

  // The view is also mounted, but hidden, on small screens.
  const isShown = () => Boolean(feedRef.current?.getClientRects().length);

  const followScroll = useEffectEvent(() => {
    if (!placed || !isShown()) return;
    const line = window.innerHeight * 0.35;
    const sections = [...feedRef.current!.children];
    const index = sections.findLastIndex(
      (section) => section.getBoundingClientRect().top <= line,
    );
    const day = days[Math.max(index, 0)];
    if (day) setReadDate(day);
  });
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(followScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // On arrival and after a filter change, stay on the day that was read. A link
  // that changes the date opens that day, or the latest one.
  const place = useEffectEvent(() => {
    const linked = writtenDate.current !== dateParam;
    if (!linked && placedFilters.current === filterKey) return;
    const date = linked ? dateParam : readDate;
    writtenDate.current = dateParam;
    placedFilters.current = filterKey;
    if (linked) setReadDate(date);
    if (isShown()) scrollToDay(date ?? latestDay ?? todayKey);
    setPlaced(true);
  });
  useLayoutEffect(() => {
    // Before the next paint, but after the scroll to the top of a navigation.
    const frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [filterKey, dateParam]);

  // Once the feed settles: load the charts around, remember the day.
  const settle = useEffectEvent(() => {
    if (!placed || !isShown()) return;
    void load(
      days
        .slice(
          Math.max(0, activeIndex - DAYS_BEFORE),
          activeIndex + DAYS_AFTER + 1,
        )
        .flatMap((day) => tradesByDate.get(day)!.map((trade) => trade.id)),
    );
    const date = activeDate === latestDay ? null : activeDate;
    if (dateParam === date) return;
    writtenDate.current = date;
    update({ date: date ?? undefined });
  });
  useEffect(() => {
    const timer = setTimeout(settle, 150);
    return () => clearTimeout(timer);
  }, [activeDate, filterKey, placed]);

  return (
    <div className="grid grid-cols-[304px_minmax(0,1fr)]">
      <WeekPanel
        trades={trades}
        tradesByDate={tradesByDate}
        activeDate={activeDate}
        todayKey={todayKey}
        mode={mode}
        onSelect={(date) => scrollToDay(date, "smooth")}
        onJump={scrollToDay}
      >
        <TextPopover
          label={filterCount ? `Filters (${filterCount})` : "Filters"}
          active={filterCount > 0}
        >
          <TradeFilterControls
            filters={filters}
            instruments={[
              ...new Set(trades.map((trade) => trade.instrument.symbol)),
            ].sort()}
            onChange={(changes) => update(changes)}
            className="flex-col items-start px-2"
          />
        </TextPopover>
      </WeekPanel>
      {days.length ? (
        <div
          ref={feedRef}
          className={cn("min-w-0 px-8", !placed && "invisible")}
        >
          {days.map((date) => (
            <JournalDay
              key={date}
              date={date}
              trades={tradesByDate.get(date)!}
              liveTrades={liveByDate.get(date) ?? NO_TRADE}
              todayKey={todayKey}
              loaded={loaded}
              onRetry={failed ? load : undefined}
            />
          ))}
        </div>
      ) : (
        <EmptyState className="min-h-[calc(100dvh-var(--desktop-header))]">
          {trades.length
            ? filterCount
              ? "No trade matches these filters"
              : `${noTradeLabel(mode)} yet`
            : "Add your first trade to start your journal"}
        </EmptyState>
      )}
    </div>
  );
}

/** The last day fills the screen, so that it can also reach the top. */
function JournalDay({
  date,
  trades,
  liveTrades,
  todayKey,
  loaded,
  onRetry,
}: {
  date: string;
  trades: Trade[];
  /** Every live trade of the day, for its statistics. */
  liveTrades: Trade[];
  todayKey: string;
  loaded: Map<string, Trade>;
  /** Set when the last loading failed. */
  onRetry?: (ids: string[]) => void;
}) {
  const day = parseISO(date);
  const live = calculateMetrics(liveTrades);
  return (
    <section className="scroll-mt-(--desktop-header) pb-10 pt-5 last:min-h-[calc(100dvh-var(--desktop-header))]">
      <p className="mb-2 flex justify-between gap-4 text-muted">
        <time dateTime={date}>
          {format(
            day,
            isSameYear(day, parseISO(todayKey))
              ? "EEEE d MMMM"
              : "EEEE d MMMM yyyy",
          )}
        </time>
        {live.total > 1 ? (
          <span>
            {countLabel(live.total, "live trade")}, {live.winRate.toFixed(0)}%
            win rate ({live.wins}W {live.losses}L {live.breakEven}BE)
            <RValue value={live.totalR} className="ml-4" />
          </span>
        ) : null}
      </p>
      <div className="grid gap-12">
        {trades.map((summary) => {
          const trade = loaded.get(summary.id);
          return (
            <JournalTrade
              key={summary.id}
              trade={trade ?? summary}
              loading={!trade}
              onRetry={onRetry ? () => onRetry([summary.id]) : undefined}
            />
          );
        })}
      </div>
    </section>
  );
}

function JournalTrade({
  trade,
  loading,
  onRetry,
}: {
  trade: Trade;
  loading: boolean;
  onRetry?: () => void;
}) {
  const href = `/trades/${trade.id}`;
  return (
    <article>
      <TradeHeading trade={trade} href={href} size="large" />
      {loading && onRetry ? (
        <button type="button" onClick={onRetry} className="text-negative">
          The charts could not be loaded. Try again
        </button>
      ) : null}
      <div className="mt-4">
        {trade.images.length ? (
          <TradeCharts trade={trade} loading={loading} />
        ) : (
          <EmptyState className="rounded-card border border-border">
            No chart
          </EmptyState>
        )}
      </div>
      {trade.notes ? (
        <p className="mt-5 max-w-[75ch] whitespace-pre-wrap px-1 text-base">
          {trade.notes}
        </p>
      ) : (
        <Link
          href={`${href}/edit#notes`}
          className="mt-5 inline-block px-1 text-base text-muted hover:text-foreground"
        >
          Write a note
        </Link>
      )}
    </article>
  );
}
