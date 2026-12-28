import Link from "next/link";
import { RValue } from "@/components/trades/result";
import { TradeList } from "@/components/trades/trade-list";
import { EmptyState } from "@/components/ui/message";
import { JOURNAL_MODES } from "@/lib/trading/config";
import { countLabel } from "@/lib/trading/format";
import { calculateMetrics } from "@/lib/trading/metrics";
import { cn } from "@/lib/utils";
import type { JournalMode, Trade } from "@/types/database";

export const COMPARISON_MODES: JournalMode[] = ["live", "study", "practice"];

/** One side of the day comparison. The two sides never show the same mode. */
export function ModeComparisonColumn({
  side,
  mode,
  otherMode,
  date,
  trades,
}: {
  side: "left" | "right";
  mode: JournalMode;
  otherMode: JournalMode;
  date: string;
  trades: Trade[];
}) {
  const modeTrades = trades.filter((trade) => trade.journal_mode === mode);
  const metrics = calculateMetrics(modeTrades);
  function href(candidate: JournalMode) {
    const nextOther = candidate === otherMode ? mode : otherMode;
    const left = side === "left" ? candidate : nextOther;
    const right = side === "right" ? candidate : nextOther;
    return `/journal/${date}?left=${left}&right=${right}`;
  }
  return (
    <section aria-label={`${JOURNAL_MODES[mode].label} performance`}>
      <nav
        aria-label={`Select ${side} comparison mode`}
        className="flex gap-x-5"
      >
        {COMPARISON_MODES.map((candidate) => (
          <Link
            key={candidate}
            href={href(candidate)}
            scroll={false}
            prefetch
            aria-current={candidate === mode ? "true" : undefined}
            className={cn(
              "flex h-11 items-center font-medium",
              candidate === mode
                ? "text-foreground"
                : "text-muted hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "border-b-[1.5px] leading-7",
                candidate === mode ? "border-primary" : "border-transparent",
              )}
            >
              {JOURNAL_MODES[candidate].label}
            </span>
          </Link>
        ))}
      </nav>
      <p className="mb-5 mt-2 flex items-baseline justify-between gap-4 text-muted">
        <span>
          {countLabel(metrics.total, "trade")}
          {metrics.total ? `, ${metrics.winRate.toFixed(0)}% win rate` : null}
        </span>
        <RValue
          value={metrics.totalR}
          className="text-2xl tracking-[-0.03em]"
        />
      </p>
      {modeTrades.length ? (
        <TradeList trades={modeTrades} />
      ) : (
        <EmptyState className="border-t border-border">
          No {mode} trade on this day
        </EmptyState>
      )}
    </section>
  );
}
