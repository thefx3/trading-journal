import { format, parseISO } from "date-fns";
import Link from "next/link";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { RValue } from "@/components/trades/result";
import { TimeframeTags } from "@/components/trades/timeframe-tags";
import { mainChart } from "@/lib/trading/charts";
import { tradeSummary } from "@/lib/trading/format";
import type { Trade } from "@/types/database";

/** The date and timeframes appear when the list itself is wide enough. */
export function TradeList({ trades }: { trades: Trade[] }) {
  return (
    <div className="@container border-t border-border">
      {trades.map((trade) => {
        const chart = mainChart(
          trade.images.filter((image) => Boolean(image.signed_url)),
        );
        return (
          <Link
            key={trade.id}
            href={`/trades/${trade.id}`}
            // It would bring no data, at the cost of a request per row.
            prefetch={false}
            className="grid min-h-[88px] grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-2 hover:bg-panel @2xl:grid-cols-[110px_64px_minmax(0,1fr)_minmax(0,1fr)_72px] @2xl:gap-6"
          >
            <time
              dateTime={trade.trade_date}
              className="hidden text-muted @2xl:block"
            >
              {format(parseISO(trade.trade_date), "d MMM yyyy")}
            </time>
            <span className="flex size-16">
              {chart ? (
                <ChartCanvas image={chart} alt="" sizes="128px" />
              ) : null}
            </span>
            <span className="min-w-0">
              <strong className="mr-2.5 text-lg font-semibold tracking-[-0.02em]">
                {trade.instrument.symbol}
              </strong>
              <span className="text-muted">{tradeSummary(trade)}</span>
              <span className="block text-sm text-muted @2xl:hidden">
                {format(parseISO(trade.trade_date), "d MMM yyyy")}
              </span>
            </span>
            <span className="hidden @2xl:block">
              <TimeframeTags trade={trade} />
            </span>
            <RValue
              value={Number(trade.realized_r ?? 0)}
              className="text-right text-lg"
            />
          </Link>
        );
      })}
    </div>
  );
}
