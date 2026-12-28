"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChartShot } from "@/components/trades/chart-shot";
import { chartAlt, orderTradeCharts } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

function scrollToImage(
  container: HTMLDivElement | null,
  index: number,
  behavior: ScrollBehavior = "smooth",
) {
  if (!container) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  container.scrollTo({
    left: container.clientWidth * index,
    behavior: calm ? "auto" : behavior,
  });
}

function imageIndex(container: HTMLDivElement) {
  return Math.round(container.scrollLeft / Math.max(container.clientWidth, 1));
}

export function MobileTradeMedia({
  images,
  symbol,
  date,
}: {
  images: TradeImage[];
  symbol: string;
  date: string;
}) {
  const visible = orderTradeCharts(
    images.filter((image) => Boolean(image.signed_url)),
  );
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inlineCarouselRef = useRef<HTMLDivElement>(null);
  const modalCarouselRef = useRef<HTMLDivElement>(null);
  const openIndexRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const frame = window.requestAnimationFrame(() =>
      scrollToImage(modalCarouselRef.current, openIndexRef.current, "auto"),
    );
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", close);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!visible.length) return null;

  function showImage(index: number) {
    const next = Math.min(Math.max(index, 0), visible.length - 1);
    scrollToImage(inlineCarouselRef.current, next);
    if (open) scrollToImage(modalCarouselRef.current, next);
  }

  function openAt(index: number) {
    openIndexRef.current = index;
    setActive(index);
    setOpen(true);
  }

  return (
    <>
      <div className="relative border-t border-border">
        <div
          ref={inlineCarouselRef}
          onScroll={(event) => setActive(imageIndex(event.currentTarget))}
          className="flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {visible.map((image, index) => {
            const alt = chartAlt(symbol, image.timeframe, date);
            return (
              <button
                key={image.id}
                type="button"
                aria-label={`Enlarge ${alt}`}
                onClick={() => openAt(index)}
                className="block h-[392px] w-full shrink-0 snap-start snap-always text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:h-[560px]"
              >
                <ChartShot
                  image={image}
                  alt={alt}
                  sizes="(max-width: 1024px) 100vw, 700px"
                  className={cn(
                    "h-full",
                    visible.length > 1 ? "pb-[46px]" : "pb-4",
                  )}
                />
              </button>
            );
          })}
        </div>
        {visible.length > 1 ? (
          <>
            {active > 0 ? (
              <InlineButton
                direction="previous"
                onClick={() => showImage(active - 1)}
              />
            ) : null}
            <div className="absolute inset-x-12 bottom-0 flex h-11 items-center justify-center">
              {visible.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Show chart ${index + 1} of ${visible.length}`}
                  aria-pressed={active === index}
                  onClick={() => showImage(index)}
                  className="grid h-11 place-items-center px-[3px]"
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full bg-border transition-all",
                      active === index && "w-[18px] bg-primary",
                    )}
                  />
                </button>
              ))}
            </div>
            {active < visible.length - 1 ? (
              <InlineButton
                direction="next"
                onClick={() => showImage(active + 1)}
              />
            ) : null}
          </>
        ) : null}
      </div>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Trade chart gallery"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md"
        >
          <div
            ref={modalCarouselRef}
            onScroll={(event) => setActive(imageIndex(event.currentTarget))}
            className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visible.map((image) => (
              <div
                key={image.id}
                onClick={() => setOpen(false)}
                className="grid h-full min-w-full snap-center place-items-center px-3 py-16"
              >
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="w-[calc(100vw-1.5rem)] max-w-[calc(100dvh-8rem)]"
                >
                  <ChartShot
                    image={image}
                    alt={chartAlt(symbol, image.timeframe, date)}
                    sizes="100vw"
                    className="aspect-square px-3"
                  />
                </div>
              </div>
            ))}
          </div>
          {active > 0 ? (
            <CarouselButton
              direction="previous"
              onClick={(event) => {
                event.stopPropagation();
                showImage(active - 1);
              }}
            />
          ) : null}
          {active < visible.length - 1 ? (
            <CarouselButton
              direction="next"
              onClick={(event) => {
                event.stopPropagation();
                showImage(active + 1);
              }}
            />
          ) : null}
          {visible.length > 1 ? (
            <div className="absolute right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-1.5 rounded-full bg-black/45 px-1.5 py-2 backdrop-blur">
              {visible.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Open chart ${index + 1}`}
                  aria-pressed={active === index}
                  onClick={(event) => {
                    event.stopPropagation();
                    showImage(index);
                  }}
                  className={cn(
                    "h-1.5 w-1.5 rounded-full bg-white/40 transition-all",
                    active === index && "h-5 bg-white",
                  )}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

/** Sits below the chart, never over it. */
function InlineButton({
  direction,
  onClick,
}: {
  direction: "previous" | "next";
  onClick: () => void;
}) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={`${direction === "previous" ? "Previous" : "Next"} chart`}
      onClick={onClick}
      className={cn(
        "absolute bottom-0 grid h-11 w-11 place-items-center rounded-full text-primary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary",
        direction === "previous" ? "left-1" : "right-1",
      )}
    >
      <span className="grid h-8 w-8 place-items-center rounded-full border border-border bg-surface">
        <Icon className="h-4 w-4" />
      </span>
    </button>
  );
}

function CarouselButton({
  direction,
  onClick,
}: {
  direction: "previous" | "next";
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={`${direction === "previous" ? "Previous" : "Next"} chart`}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur transition hover:bg-black/65",
        direction === "previous" ? "left-3" : "right-3",
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
