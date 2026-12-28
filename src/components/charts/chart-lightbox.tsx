"use client";

import { useRef, useState } from "react";
import {
  ChartCarousel,
  type ChartCarouselHandle,
} from "@/components/charts/chart-carousel";
import { FullScreenDialog } from "@/components/ui/full-screen-dialog";
import type { TradeImage } from "@/types/database";

/** The charts of a trade, full screen. Mount it to open it. */
export function ChartLightbox({
  images,
  symbol,
  date,
  initialIndex,
  onClose,
}: {
  images: TradeImage[];
  symbol: string;
  date: string;
  initialIndex: number;
  onClose: () => void;
}) {
  const carousel = useRef<ChartCarouselHandle>(null);
  const [active, setActive] = useState(initialIndex);
  return (
    <FullScreenDialog
      title={`${symbol} charts`}
      item="chart"
      onClose={onClose}
      onPrevious={
        active > 0 ? () => carousel.current?.show(active - 1) : undefined
      }
      onNext={
        active < images.length - 1
          ? () => carousel.current?.show(active + 1)
          : undefined
      }
    >
      <ChartCarousel
        ref={carousel}
        images={images}
        symbol={symbol}
        date={date}
        initialIndex={initialIndex}
        priority
        chartAction="Close"
        onChartClick={onClose}
        onActiveChange={setActive}
        tabsClassName="justify-center py-1"
      />
    </FullScreenDialog>
  );
}
