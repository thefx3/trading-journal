"use client";

import { useState } from "react";
import { ChartCarousel } from "@/components/charts/chart-carousel";
import { ChartLightbox } from "@/components/charts/chart-lightbox";
import { TradeHeading } from "@/components/trades/trade-heading";
import { orderTradeCharts } from "@/lib/trading/charts";
import type { Trade } from "@/types/database";

/** A trade that fills its parent: heading, one chart, timeframes below. */
export function MobileTradePost({
  trade,
  href,
  priority,
  loading = false,
  onRetry,
}: {
  trade: Trade;
  href: string;
  priority?: boolean;
  /** Keeps the place of charts whose URL has not arrived yet. */
  loading?: boolean;
  /** Set when the last loading failed. */
  onRetry?: () => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const images = orderTradeCharts(
    loading
      ? trade.images
      : trade.images.filter((image) => Boolean(image.signed_url)),
  );
  const chart = { images, symbol: trade.instrument.symbol };
  return (
    <article className="flex h-full flex-col pb-4 pt-5">
      <div className="px-5">
        <TradeHeading trade={trade} href={href} size="medium" />
      </div>
      {loading && onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="h-11 px-5 text-left text-negative"
        >
          The charts could not be loaded. Try again
        </button>
      ) : null}
      {images.length ? (
        <ChartCarousel
          {...chart}
          date={trade.trade_date}
          priority={priority}
          chartAction="Enlarge"
          onChartClick={(index) => !loading && setOpenIndex(index)}
          className="pt-3"
          tabsClassName="px-5 pt-2"
        />
      ) : (
        <p className="grid flex-1 place-items-center text-muted">No chart</p>
      )}
      {openIndex === null ? null : (
        <ChartLightbox
          {...chart}
          date={trade.trade_date}
          initialIndex={openIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </article>
  );
}
