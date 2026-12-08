import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MobileTradeMedia } from "@/components/mobile/trade-media";
import { JournalModeMarker } from "@/components/trades/journal-mode";
import { RValue } from "@/components/trades/result";
import { SESSION_LABELS } from "@/lib/trading/config";
import type { Trade } from "@/types/database";

export function MobileTradeCard({
  trade,
  href,
  footerLabel,
}: {
  trade: Trade;
  href: string;
  footerLabel: string;
}) {
  const direction = trade.direction
    ? `${trade.direction[0].toUpperCase()}${trade.direction.slice(1)}`
    : "—";
  return (
    <article className="border-y border-border/70 bg-surface sm:rounded-xl sm:border">
      <Link href={href} className="flex min-w-0 items-center gap-3 px-3 py-3.5">
        <JournalModeMarker mode={trade.journal_mode} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {trade.instrument.symbol}
            <span className="mx-2 font-normal text-subtle">·</span>
            <span className="font-normal text-secondary">{direction}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {SESSION_LABELS[trade.session]}
          </p>
        </div>
        <RValue
          value={Number(trade.realized_r ?? 0)}
          className="shrink-0 text-xl font-semibold"
        />
      </Link>
      {trade.images.some((image) => image.signed_url) ? (
        <MobileTradeMedia images={trade.images} />
      ) : (
        <div className="grid aspect-[4/3] place-items-center bg-chart-frame text-sm text-subtle">
          No chart
        </div>
      )}
      <Link
        href={href}
        className="flex items-center justify-between px-3 py-3 text-xs font-medium text-muted"
      >
        {footerLabel}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </article>
  );
}
