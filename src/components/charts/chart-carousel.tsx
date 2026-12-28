"use client";

import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { chartAlt, timeframeLabel } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

export type ChartCarouselHandle = { show: (index: number) => void };

/**
 * One chart at a time: swipe, or choose a timeframe below. `images` goes from
 * the highest timeframe to the entry. The parent must give it a height.
 */
export function ChartCarousel({
  images,
  symbol,
  date,
  initialIndex = images.length - 1,
  priority,
  chartAction,
  onChartClick,
  onActiveChange,
  className,
  tabsClassName,
  ref,
}: {
  images: TradeImage[];
  symbol: string;
  date: string;
  initialIndex?: number;
  priority?: boolean;
  /** What a click on a chart does, for its accessible name. */
  chartAction: "Enlarge" | "Close";
  onChartClick: (index: number) => void;
  onActiveChange?: (index: number) => void;
  className?: string;
  tabsClassName?: string;
  ref?: Ref<ChartCarouselHandle>;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(initialIndex);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollLeft = track.clientWidth * initialIndex;
  }, [initialIndex]);

  function show(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: track.clientWidth * index,
      behavior: calm ? "auto" : "smooth",
    });
  }
  useImperativeHandle(ref, () => ({ show }));

  function syncActive(track: HTMLDivElement) {
    const index = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    if (index === active) return;
    setActive(index);
    onActiveChange?.(index);
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div
        ref={trackRef}
        onScroll={(event) => syncActive(event.currentTarget)}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]"
      >
        {images.map((image, index) => {
          const alt = chartAlt(symbol, image.timeframe, date);
          return (
            <button
              key={image.id}
              type="button"
              aria-label={`${chartAction} ${alt}`}
              onClick={() => onChartClick(index)}
              className={cn(
                "flex h-full w-full shrink-0 snap-start snap-always",
                index === initialIndex && "[scroll-initial-target:nearest]",
              )}
            >
              <ChartCanvas
                image={image}
                alt={alt}
                sizes="100vw"
                priority={priority && index === initialIndex}
              />
            </button>
          );
        })}
      </div>
      <div
        role="group"
        aria-label="Timeframe"
        className={cn("flex min-h-11 shrink-0 gap-6", tabsClassName)}
      >
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            aria-pressed={index === active}
            onClick={() => show(index)}
            className={cn(
              "h-11 min-w-9 border-b-[1.5px] text-base font-medium",
              index === active
                ? "border-primary text-foreground"
                : "border-transparent text-muted",
              images.length === 1 && "border-transparent",
            )}
          >
            {timeframeLabel(image.timeframe) || `Chart ${index + 1}`}
          </button>
        ))}
      </div>
    </div>
  );
}
