import { format, parseISO } from "date-fns";
import Link from "next/link";
import { RValue } from "@/components/trades/result";
import { outcomeOf } from "@/lib/trading/charts";
import { JOURNAL_MODES, SESSION_LABELS } from "@/lib/trading/config";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

/** The single header of a trade post. `compact` is the mobile version. */
export function TradePostHeader({
  trade,
  href,
  compact = false,
}: {
  trade: Trade;
  href: string;
  compact?: boolean;
}) {
  const realizedR = Number(trade.realized_r ?? 0);
  const direction = trade.direction
    ? `${trade.direction[0].toUpperCase()}${trade.direction.slice(1)}`
    : "—";
  return (
    <Link
      href={href}
      prefetch={compact ? undefined : true}
      className="group flex items-stretch focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    >
      <span
        className={cn(
          "flex min-w-0 flex-1",
          compact
            ? "items-baseline gap-2.5 px-4 py-[15px]"
            : "flex-wrap items-center gap-x-3 gap-y-1 px-5 py-[18px]",
        )}
      >
        <strong
          className={cn(
            "font-semibold leading-[1.3]",
            compact ? "text-[17px]" : "text-xl",
          )}
        >
          {trade.instrument.symbol}
        </strong>
        <span
          className={cn(
            "min-w-0 text-muted transition group-hover:text-foreground",
            compact ? "text-sm" : "text-[15px]",
          )}
        >
          {direction} · {SESSION_LABELS[trade.session]} ·{" "}
          {JOURNAL_MODES[trade.journal_mode].label}
        </span>
        {compact ? null : (
          <time
            dateTime={trade.trade_date}
            className="ml-auto text-[13px] text-muted"
          >
            {format(parseISO(trade.trade_date), "d MMM yyyy")}
          </time>
        )}
      </span>
      <span
        data-outcome={outcomeOf(realizedR)}
        className={cn(
          "outcome grid shrink-0 place-items-center",
          compact ? "px-5" : "px-7",
        )}
      >
        <RValue
          value={realizedR}
          className={cn(
            "font-bold leading-none text-inherit",
            compact ? "text-xl" : "text-2xl",
          )}
        />
      </span>
    </Link>
  );
}
