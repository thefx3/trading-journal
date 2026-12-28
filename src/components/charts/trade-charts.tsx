"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { deleteTradeImage } from "@/app/actions/trades";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { ChartLightbox } from "@/components/charts/chart-lightbox";
import {
  chartAlt,
  orderTradeCharts,
  timeframeLabel,
} from "@/lib/trading/charts";
import { cn } from "@/lib/utils";
import type { Trade, TradeImage } from "@/types/database";

const OTHER_HEIGHT = "h-[260px] lg:h-auto";
const ONE_ROW = "lg:h-[clamp(420px,calc(100dvh-250px),820px)]";
const ENTRY_COLUMNS = "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]";
/** By number of charts. With two, the columns line up with the first row. */
const SECOND_ROW: Record<number, string> = {
  2: ENTRY_COLUMNS,
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/**
 * Every chart of a trade at once, in two rows at most. The entry (lowest
 * timeframe) is always the largest, and nothing is cropped:
 * - 2 or 3 charts: the others in a column, the entry beside them;
 * - 4 or more: one other and the entry, then a second row with the rest.
 */
export function TradeCharts({
  trade,
  deletable = false,
  loading = false,
}: {
  trade: Trade;
  deletable?: boolean;
  /** Keeps the place of charts whose URL has not arrived yet. */
  loading?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const images = orderTradeCharts(
    loading
      ? trade.images
      : trade.images.filter((image) => Boolean(image.signed_url)),
  );
  if (!images.length) return null;
  const symbol = trade.instrument.symbol;
  const entryIndex = images.length - 1;
  const panel = (index: number, className?: string) => (
    <ChartPanel
      key={images[index].id}
      image={images[index]}
      alt={chartAlt(symbol, images[index].timeframe, trade.trade_date)}
      entry={index === entryIndex}
      tradeId={deletable ? trade.id : undefined}
      disabled={loading}
      onOpen={() => setOpenIndex(index)}
      className={className ?? OTHER_HEIGHT}
    />
  );
  const others = images.slice(0, -1).map((_, index) => index);
  const entry = panel(entryIndex, "h-[400px] lg:order-last lg:h-auto");
  return (
    <>
      {images.length === 1 ? (
        panel(0, cn("h-[400px]", ONE_ROW))
      ) : images.length <= 3 ? (
        <div
          className={cn(
            "grid gap-3.5 lg:grid-cols-[minmax(180px,26%)_minmax(0,1fr)]",
            ONE_ROW,
          )}
        >
          {entry}
          <div className="grid min-h-0 gap-3.5 lg:auto-rows-fr">
            {others.map((index) => panel(index))}
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 lg:h-[clamp(600px,calc(100dvh-196px),980px)] lg:grid-rows-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <div className={cn("grid min-h-0 gap-3.5", ENTRY_COLUMNS)}>
            {entry}
            {panel(0)}
          </div>
          <div
            className={cn(
              "grid min-h-0 gap-3.5 sm:max-lg:grid-cols-2",
              SECOND_ROW[images.length - 2] ?? SECOND_ROW[4],
            )}
          >
            {others.slice(1).map((index) => panel(index))}
          </div>
        </div>
      )}
      {openIndex === null ? null : (
        <ChartLightbox
          images={images}
          symbol={symbol}
          date={trade.trade_date}
          initialIndex={openIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </>
  );
}

function ChartPanel({
  image,
  alt,
  entry,
  tradeId,
  disabled,
  onOpen,
  className,
}: {
  image: TradeImage;
  alt: string;
  entry: boolean;
  /** Set when the chart can be deleted from here. */
  tradeId?: string;
  disabled: boolean;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "flex min-h-0 min-w-0 flex-col rounded-card border border-border px-3 pb-3 pt-2.5",
        className,
      )}
    >
      <figcaption className="flex items-center gap-2 text-sm font-medium leading-5 pl-1">
        {timeframeLabel(image.timeframe)}
        {entry ? <span className="text-primary">Entry</span> : null}
        {tradeId ? (
          <form action={deleteTradeImage} className="-my-2 -mr-2 ml-auto">
            <input type="hidden" name="imageId" value={image.id} />
            <input type="hidden" name="tradeId" value={tradeId} />
            <button
              aria-label={`Delete ${alt}`}
              className="icon-button text-muted hover:text-negative"
            >
              <Trash2 aria-hidden className="size-4" />
            </button>
          </form>
        ) : null}
      </figcaption>
      <button
        type="button"
        aria-label={`Enlarge ${alt}`}
        disabled={disabled}
        onClick={onOpen}
        className="mt-1 flex min-h-0 flex-1 cursor-zoom-in!"
      >
        <ChartCanvas
          image={image}
          alt={alt}
          sizes={entry ? "100vw" : "(max-width: 1023px) 100vw, 50vw"}
        />
      </button>
    </figure>
  );
}
