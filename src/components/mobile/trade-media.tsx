"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TradeChartImage } from "@/components/trades/trade-chart-image";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

function scrollToImage(
  container: HTMLDivElement | null,
  index: number,
  behavior: ScrollBehavior = "smooth",
) {
  if (!container) return;
  container.scrollTo({ left: container.clientWidth * index, behavior });
}

function imageIndex(container: HTMLDivElement) {
  return Math.round(container.scrollLeft / Math.max(container.clientWidth, 1));
}

export function MobileTradeMedia({ images }: { images: TradeImage[] }) {
  const visible = images.filter(
    (image): image is TradeImage & { signed_url: string } =>
      Boolean(image.signed_url),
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
    setActive(next);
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
      <div className="relative overflow-hidden bg-chart-frame">
        <div
          ref={inlineCarouselRef}
          onScroll={(event) => setActive(imageIndex(event.currentTarget))}
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {visible.map((image, index) => (
            <button
              key={image.id}
              type="button"
              aria-label={`Enlarge chart ${index + 1} of ${visible.length}`}
              onClick={() => openAt(index)}
              className="grid min-w-full snap-center place-items-center overflow-hidden bg-chart-frame text-left"
            >
              <TradeChartImage
                image={image}
                alt={`${image.timeframe} trade chart`}
                label={image.timeframe}
                sizes="(max-width: 1024px) 100vw, 700px"
                frameAspect={
                  image.capture_preset === "standard" ? "1:1" : "4:3"
                }
                className="rounded-none border-0"
                interactive={false}
              />
            </button>
          ))}
        </div>
        {active > 0 ? (
          <CarouselButton
            direction="previous"
            onClick={() => showImage(active - 1)}
          />
        ) : null}
        {active < visible.length - 1 ? (
          <CarouselButton
            direction="next"
            onClick={() => showImage(active + 1)}
          />
        ) : null}
        {visible.length > 1 ? (
          <CarouselDots
            count={visible.length}
            active={active}
            onSelect={showImage}
          />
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
          <button
            type="button"
            aria-label="Close gallery"
            onClick={() => setOpen(false)}
            className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-30 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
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
                  className="relative aspect-square w-[calc(100vw-1.5rem)] max-w-[calc(100dvh-8rem)]"
                >
                  <Image
                    src={image.signed_url}
                    alt={`${image.timeframe} trade chart`}
                    fill
                    sizes="100vw"
                    className="object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
          {active > 0 ? (
            <CarouselButton
              direction="previous"
              modal
              onClick={(event) => {
                event.stopPropagation();
                showImage(active - 1);
              }}
            />
          ) : null}
          {active < visible.length - 1 ? (
            <CarouselButton
              direction="next"
              modal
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

function CarouselDots({
  count,
  active,
  onSelect,
}: {
  count: number;
  active: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex h-7 items-center justify-center gap-1.5 border-t border-border/70 bg-surface">
      {Array.from({ length: count }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-label={`Open chart ${index + 1}`}
          aria-pressed={active === index}
          onClick={() => onSelect(index)}
          className={cn(
            "h-1.5 w-1.5 rounded-full bg-subtle/55 transition-all",
            active === index && "w-4 bg-primary",
          )}
        />
      ))}
    </div>
  );
}

function CarouselButton({
  direction,
  modal = false,
  onClick,
}: {
  direction: "previous" | "next";
  modal?: boolean;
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
        direction === "previous" ? "left-2" : "right-2",
        modal && direction === "previous" && "left-3",
        modal && direction === "next" && "right-3",
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
