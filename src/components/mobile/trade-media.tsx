"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { TradeChartImage } from "@/components/trades/trade-chart-image";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

export function MobileTradeMedia({ images }: { images: TradeImage[] }) {
  const visible = images.filter((image) => image.signed_url);
  const [active, setActive] = useState(0);
  const image = visible[active];
  if (!image) return null;
  return (
    <div className="relative bg-chart-frame">
      <TradeChartImage
        image={image}
        alt={`${image.timeframe} trade chart`}
        label={image.timeframe}
        sizes="(max-width: 1024px) 100vw, 700px"
        frameAspect={image.capture_preset === "standard" ? "1:1" : "4:3"}
        className="rounded-none"
        interactive
      />
      {active > 0 ? (
        <button
          type="button"
          aria-label="Previous chart"
          onClick={() => setActive((value) => value - 1)}
          className="absolute left-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/55 text-white"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      ) : null}
      {active < visible.length - 1 ? (
        <button
          type="button"
          aria-label="Next chart"
          onClick={() => setActive((value) => value + 1)}
          className="absolute right-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/55 text-white"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      ) : null}
      {visible.length > 1 ? (
        <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/50 px-2 py-1.5">
          {visible.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Open chart ${index + 1}`}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              className={cn(
                "h-1.5 w-1.5 rounded-full bg-white/40 transition",
                active === index && "w-4 bg-white",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
