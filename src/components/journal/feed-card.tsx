import { FeedImageGallery } from "@/components/journal/feed-image-gallery";
import { TradePostHeader } from "@/components/trades/trade-post-header";
import { orderTradeCharts } from "@/lib/trading/charts";
import type { Trade } from "@/types/database";

export function FeedCard({ trade }: { trade: Trade }) {
  const charts = orderTradeCharts(
    trade.images.filter((image) => Boolean(image.signed_url)),
  );
  return (
    <article className="@container overflow-hidden rounded-[14px] border border-border bg-surface shadow-[0_10px_28px_-18px_rgb(30_20_10/0.18)]">
      <TradePostHeader trade={trade} href={`/trades/${trade.id}`} />
      {charts.length ? (
        <FeedImageGallery
          images={charts}
          symbol={trade.instrument.symbol}
          date={trade.trade_date}
        />
      ) : null}
    </article>
  );
}
