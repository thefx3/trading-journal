import { MobileTradeMedia } from "@/components/mobile/trade-media";
import { TradePostHeader } from "@/components/trades/trade-post-header";
import type { Trade } from "@/types/database";

export function MobileTradeCard({
  trade,
  href,
}: {
  trade: Trade;
  href: string;
}) {
  return (
    <article className="min-w-0 border-y border-border bg-surface sm:border-x">
      <TradePostHeader trade={trade} href={href} compact />
      <MobileTradeMedia
        images={trade.images}
        symbol={trade.instrument.symbol}
        date={trade.trade_date}
      />
    </article>
  );
}
