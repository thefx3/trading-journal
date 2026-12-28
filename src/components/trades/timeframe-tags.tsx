import { isKnownTimeframe } from "@/lib/trading/config";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/database";

/** The timeframes of a trade's charts, each in a small quiet tag. */
export function TimeframeTags({
  trade,
  className,
}: {
  trade: Trade;
  className?: string;
}) {
  const timeframes = [
    ...new Set(trade.images.map((image) => image.timeframe)),
  ].filter(isKnownTimeframe);
  if (!timeframes.length) return null;
  return (
    <span
      aria-label="Timeframes"
      role="group"
      className={cn("flex flex-wrap gap-1", className)}
    >
      {timeframes.map((timeframe) => (
        <span
          key={timeframe}
          className="rounded-md bg-track px-1.5 text-xs leading-5 text-muted"
        >
          {timeframe}
        </span>
      ))}
    </span>
  );
}
