"use client";

import Link from "next/link";
import { format } from "date-fns";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { JournalModeMarker } from "@/components/trades/journal-mode";
import { RValue } from "@/components/trades/result";
import { ChartShot } from "@/components/trades/chart-shot";
import { chartAlt } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";
import { SESSION_LABELS } from "@/lib/trading/config";
import type { Trade, TradeImage } from "@/types/database";

function enlargedRowClass(imageCount: number) {
  if (imageCount === 1) return "w-full max-w-5xl grid-cols-1";
  if (imageCount === 2) return "w-full max-w-[1500px] grid-cols-2";
  return "w-full";
}

function TradeCardGallery({
  images,
  symbol,
  date,
}: {
  images: TradeImage[];
  symbol: string;
  date: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <div
        className="grid items-start gap-px bg-border"
        style={{
          gridTemplateColumns: `repeat(${images.length}, minmax(0, 1fr))`,
        }}
      >
        {images.map((image) => (
          <button
            key={image.id}
            type="button"
            aria-label={`Open all ${symbol} charts from ${image.timeframe}`}
            onClick={() => setOpen(true)}
            className="min-w-0 cursor-zoom-in text-left ring-1 ring-inset ring-border focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/60"
          >
            <ChartShot
              image={image}
              alt={chartAlt(symbol, image.timeframe, date)}
              sizes="(max-width: 640px) 12rem, (max-width: 1024px) 14rem, 18rem"
              className="aspect-square px-2 py-2 sm:aspect-[6/5] sm:px-3"
            />
          </button>
        ))}
      </div>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${symbol} trade charts`}
          className="fixed inset-0 z-[100] flex items-center bg-background/70 px-4 backdrop-blur-md sm:px-8 lg:px-12"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            aria-label="Close charts"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 z-20 grid h-10 w-10 cursor-pointer place-items-center rounded-md border border-border bg-background/90 text-foreground shadow-lg transition hover:bg-control-hover sm:right-8 sm:top-8"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="w-full overflow-hidden bg-chart-frame shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className={cn(
                "grid items-start gap-px bg-border",
                enlargedRowClass(images.length),
              )}
              style={
                images.length > 2
                  ? {
                      gridTemplateColumns: `repeat(${images.length}, minmax(0, 1fr))`,
                    }
                  : undefined
              }
            >
              {images.map((image) => (
                <div key={image.id} className="ring-1 ring-inset ring-border">
                  <ChartShot
                    image={image}
                    alt={chartAlt(symbol, image.timeframe, date)}
                    sizes="(max-width: 960px) 320px, 50vw"
                    className="aspect-[6/5] max-h-[80vh] px-2 py-2 sm:px-4 sm:py-3.5"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function TradeCardView({ trades }: { trades: Trade[] }) {
  return (
    <div className="grid gap-4">
      {trades.map((trade) => {
        const direction = trade.direction
          ? `${trade.direction[0].toUpperCase()}${trade.direction.slice(1)}`
          : "—";
        const images = trade.images.filter((image) => image.signed_url);
        return (
          <article
            key={trade.id}
            className="surface overflow-hidden transition hover:border-primary/20"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/70 px-4 py-3.5 sm:px-5">
              <time
                dateTime={trade.trade_date}
                className="text-xs text-muted sm:min-w-24"
              >
                {format(
                  new Date(`${trade.trade_date}T12:00:00`),
                  "MMM d, yyyy",
                )}
              </time>
              <Link
                href={`/trades/${trade.id}`}
                className="group flex min-w-0 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <JournalModeMarker mode={trade.journal_mode} />
                <p className="truncate text-sm text-secondary transition group-hover:text-foreground sm:text-base">
                  <strong className="font-semibold text-foreground">
                    {trade.instrument.symbol}
                  </strong>
                  <span className="mx-2 text-subtle">|</span>
                  {direction}
                  <span className="mx-2 text-subtle">|</span>
                  {SESSION_LABELS[trade.session]}
                </p>
              </Link>
              <RValue
                value={Number(trade.realized_r ?? 0)}
                className="ml-auto text-xl font-semibold"
              />
            </div>
            {images.length ? (
              <TradeCardGallery
                images={images}
                symbol={trade.instrument.symbol}
                date={trade.trade_date}
              />
            ) : (
              <div className="p-4 sm:p-5">
                <Link
                  href={`/trades/${trade.id}`}
                  className="grid min-h-28 place-items-center rounded-lg border border-dashed border-border/70 text-sm text-subtle transition hover:border-primary/25 hover:text-muted"
                >
                  No charts attached
                </Link>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
