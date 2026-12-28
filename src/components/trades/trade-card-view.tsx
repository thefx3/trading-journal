"use client";

import { format, parseISO } from "date-fns";
import { useState } from "react";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { ChartLightbox } from "@/components/charts/chart-lightbox";
import { TradeHeading } from "@/components/trades/trade-heading";
import { TimeframeTags } from "@/components/trades/timeframe-tags";
import { chartAlt, orderTradeCharts } from "@/lib/trading/charts";
import type { Trade } from "@/types/database";

export function TradeCardView({ trades }: { trades: Trade[] }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {trades.map((trade) => (
        <TradeCard key={trade.id} trade={trade} />
      ))}
    </div>
  );
}

function TradeCard({ trade }: { trade: Trade }) {
  const [open, setOpen] = useState(false);
  const images = orderTradeCharts(
    trade.images.filter((image) => Boolean(image.signed_url)),
  );
  const main = images.at(-1);
  const symbol = trade.instrument.symbol;
  return (
    <article className="flex h-[350px] min-w-0 flex-col rounded-card border border-border px-[18px] py-4">
      <TradeHeading trade={trade} href={`/trades/${trade.id}`} size="small" />
      {main ? (
        <button
          type="button"
          aria-label={`Enlarge ${symbol} charts`}
          onClick={() => setOpen(true)}
          className="my-3 flex min-h-0 flex-1 cursor-zoom-in!"
        >
          <ChartCanvas
            image={main}
            alt={chartAlt(symbol, main.timeframe, trade.trade_date)}
            sizes="(max-width: 639px) 100vw, 40vw"
          />
        </button>
      ) : (
        <p className="grid flex-1 place-items-center text-muted">No chart</p>
      )}
      <div className="flex items-end justify-between gap-3 text-sm text-muted">
        <time dateTime={trade.trade_date} className="whitespace-nowrap">
          {format(parseISO(trade.trade_date), "EEE d MMM yyyy")}
        </time>
        <TimeframeTags trade={trade} className="justify-end" />
      </div>
      {open ? (
        <ChartLightbox
          images={images}
          symbol={symbol}
          date={trade.trade_date}
          initialIndex={images.length - 1}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </article>
  );
}
