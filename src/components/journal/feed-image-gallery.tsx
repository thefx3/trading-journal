"use client";

import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteTradeImage } from "@/app/actions/trades";
import { TradeShots } from "@/components/journal/trade-shots";
import { ChartShot } from "@/components/trades/chart-shot";
import { chartAlt } from "@/lib/trading/charts";
import type { TradeImage } from "@/types/database";

const MODAL_PAGE_SIZE = 3;
const labels = {
  htf_analysis: "HTF Analysis",
  setup: "Context",
  entry: "Entry",
  management: "Management",
  exit: "Exit",
  other: "Chart",
} as const;

function contextLabel(image: TradeImage) {
  return image.context?.name ?? labels[image.image_type];
}

export function FeedImageGallery({
  images,
  symbol,
  date,
  variant = "feed",
  tradeId,
}: {
  images: TradeImage[];
  symbol: string;
  date: string;
  variant?: "feed" | "detail";
  tradeId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pageStart, setPageStart] = useState(0);
  const [modalPageSize, setModalPageSize] = useState(MODAL_PAGE_SIZE);
  const visible = images.slice(pageStart, pageStart + modalPageSize);
  const previous = () =>
    setPageStart((value) => Math.max(0, value - modalPageSize));
  const next = () =>
    setPageStart((value) =>
      Math.min(
        Math.floor((images.length - 1) / modalPageSize) * modalPageSize,
        value + modalPageSize,
      ),
    );
  function openAt(index: number) {
    setPageStart(Math.floor(index / modalPageSize) * modalPageSize);
    setOpen(true);
  }

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const syncPageSize = () => {
      const nextSize = media.matches ? 1 : MODAL_PAGE_SIZE;
      setModalPageSize(nextSize);
      setPageStart((value) => Math.floor(value / nextSize) * nextSize);
    };
    syncPageSize();
    media.addEventListener("change", syncPageSize);
    return () => media.removeEventListener("change", syncPageSize);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowLeft")
        setPageStart((value) => Math.max(0, value - modalPageSize));
      if (event.key === "ArrowRight")
        setPageStart((value) =>
          Math.min(
            Math.floor((images.length - 1) / modalPageSize) * modalPageSize,
            value + modalPageSize,
          ),
        );
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [images.length, modalPageSize, open]);

  return (
    <>
      {variant === "detail" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <figure
              key={image.id}
              className="relative overflow-hidden rounded-lg border border-border bg-surface"
            >
              {tradeId ? (
                <form
                  action={deleteTradeImage}
                  className="absolute right-2 top-2 z-10"
                >
                  <input type="hidden" name="imageId" value={image.id} />
                  <input type="hidden" name="tradeId" value={tradeId} />
                  <button
                    aria-label="Delete chart"
                    className="grid h-7 w-7 cursor-pointer place-items-center rounded bg-background/90 text-negative transition hover:bg-negative/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              ) : null}
              <button
                type="button"
                aria-label={`Open ${contextLabel(image)} chart gallery`}
                onClick={() => openAt(index)}
                className="block w-full cursor-zoom-in text-left"
              >
                <ChartShot
                  image={image}
                  alt={chartAlt(symbol, image.timeframe, date)}
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 35vw"
                  className="aspect-[6/5]"
                />
              </button>
            </figure>
          ))}
        </div>
      ) : (
        <TradeShots
          images={images}
          symbol={symbol}
          date={date}
          onOpen={openAt}
        />
      )}
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Trade charts"
          className="fixed inset-0 z-[100] flex items-center bg-background/65 px-4 py-16 backdrop-blur-md sm:px-16"
          onClick={() => setOpen(false)}
        >
          {pageStart > 0 ? (
            <button
              type="button"
              aria-label="Previous charts"
              onClick={(event) => {
                event.stopPropagation();
                previous();
              }}
              className="absolute left-2 z-20 grid h-11 w-11 cursor-pointer place-items-center rounded-md border border-border bg-background/85 shadow-lg transition hover:bg-control-hover sm:left-5"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          ) : null}
          <div
            className={`mx-auto grid max-h-full w-full max-w-[1600px] gap-3 sm:gap-5 ${visible.length === 1 ? "max-w-2xl grid-cols-1" : visible.length === 2 ? "max-w-5xl sm:grid-cols-2" : "sm:grid-cols-3"}`}
            onClick={(event) => event.stopPropagation()}
          >
            {visible.map((image) => (
              <figure key={image.id} className="min-w-0">
                <ChartShot
                  image={image}
                  alt={chartAlt(symbol, image.timeframe, date)}
                  sizes="(max-width: 640px) 92vw, 32vw"
                  priority
                  className="mx-auto aspect-[6/5] max-h-[72vh] shadow-xl"
                />
              </figure>
            ))}
          </div>
          {pageStart + modalPageSize < images.length ? (
            <button
              type="button"
              aria-label="Next charts"
              onClick={(event) => {
                event.stopPropagation();
                next();
              }}
              className="absolute right-2 z-20 grid h-11 w-11 cursor-pointer place-items-center rounded-md border border-border bg-background/85 shadow-lg transition hover:bg-control-hover sm:right-5"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          ) : null}
          {images.length > modalPageSize ? (
            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs text-muted">
              {pageStart + 1}-
              {Math.min(pageStart + modalPageSize, images.length)} of{" "}
              {images.length}
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
