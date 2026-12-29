import Link from "next/link";
import { RValue } from "@/components/trades/result";
import { tradeSummary } from "@/lib/trading/format";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

const SIZES = {
  small: { symbol: "text-lg", summary: "text-sm" },
  medium: { symbol: "text-2xl", summary: "text-base" },
  large: { symbol: "text-[28px]", summary: "text-[17px]" },
};

/** "MGC  Short, Asia  +2R": the one heading of a trade, at every size. */
export function TradeHeading({
  trade,
  href,
  size,
}: {
  trade: Trade;
  href?: string;
  size: keyof typeof SIZES;
}) {
  const { symbol, summary } = SIZES[size];
  const content = (
    <>
      <strong
        className={cn("font-semibold leading-tight tracking-[-0.03em]", symbol)}
      >
        {trade.instrument.symbol}
      </strong>
      <span className={cn("min-w-0 truncate text-muted", summary)}>
        {tradeSummary(trade)}
      </span>
      {trade.realized_r == null ? null : (
        <RValue
          value={Number(trade.realized_r)}
          className={cn("ml-auto leading-tight tracking-[-0.03em]", symbol)}
        />
      )}
    </>
  );
  const className = "flex items-baseline gap-2.5";
  return (
    <h2>
      {href ? (
        <Link
          href={href}
          prefetch={false}
          className={cn(className, "hover:text-primary")}
        >
          {content}
        </Link>
      ) : (
        <span className={className}>{content}</span>
      )}
    </h2>
  );
}
