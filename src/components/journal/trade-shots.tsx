import { ChevronDown, ChevronRight } from "lucide-react";
import { ChartShot } from "@/components/trades/chart-shot";
import { chartAlt } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

/**
 * Desktop charts of a post: one panel, 1 px dividers. `images` goes from the
 * highest timeframe to the entry, which is last and gets the most space.
 */
export function TradeShots({
  images,
  symbol,
  date,
  onOpen,
}: {
  images: TradeImage[];
  symbol: string;
  date: string;
  onOpen: (index: number) => void;
}) {
  const count = images.length;
  const many = count > 3;
  const shots = images.map((image, index) => ({
    image,
    index,
    main: index === count - 1,
  }));
  // The entry is on top of the other charts, so it also comes first in the DOM.
  if (many) shots.unshift(shots.pop()!);

  return (
    <div
      className={cn(
        "gap-px border-t border-border bg-border",
        many ? "flex flex-wrap" : "grid",
        count === 1 && "auto-rows-[380px] @2xl:auto-rows-[440px]",
        count === 2 &&
          "auto-rows-[320px] grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @2xl:auto-rows-[400px]",
        count === 3 &&
          "auto-rows-[190px] grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @2xl:auto-rows-[236px]",
      )}
    >
      {shots.map(({ image, index, main }) => {
        const alt = chartAlt(symbol, image.timeframe, date);
        const pointsDown = count === 3 && index === 0;
        const Arrow = pointsDown ? ChevronDown : ChevronRight;
        return (
          <div
            key={image.id}
            className={cn(
              "relative min-h-0 min-w-0",
              count === 3 && main && "col-start-2 row-span-2 row-start-1",
              count === 3 && !main && "col-start-1",
              many &&
                (main
                  ? "h-[380px] basis-full @2xl:h-[440px]"
                  : "h-[190px] flex-[1_1_180px] @2xl:h-[236px]"),
            )}
          >
            <button
              type="button"
              aria-label={`Enlarge ${alt}`}
              onClick={() => onOpen(index)}
              className="block h-full w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            >
              <ChartShot
                image={image}
                alt={alt}
                sizes={
                  main
                    ? "(max-width: 1279px) 70vw, 50vw"
                    : "(max-width: 1279px) 35vw, 25vw"
                }
                className={cn("h-full", main && "px-5 py-4")}
              />
            </button>
            {!many && !main ? (
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute z-10 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-border bg-surface text-primary",
                  pointsDown ? "left-1/2 top-full" : "left-full top-1/2",
                )}
              >
                <Arrow className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
