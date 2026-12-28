import Image from "next/image";
import { timeframeLabel } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

type ChartSource = Pick<TradeImage, "is_composed" | "capture_preset"> & {
  signed_url?: string | null;
};

/**
 * A chart fitted inside its parent, never cropped, without its white
 * background. Files stored with `is_composed` carry a title and a date in white
 * bands above and below the chart: covering a box with the chart's own ratio
 * hides exactly those bands.
 *
 * The parent must give it a height. The background belongs here, because a size
 * container can isolate blending from what is behind it.
 */
export function ChartCanvas({
  image,
  alt,
  sizes = "(max-width: 640px) 100vw, 40vw",
  priority,
  className,
}: {
  image: ChartSource;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const ratio = image.capture_preset === "wide" ? 16 / 9 : 4 / 3;
  const picture = image.signed_url ? (
    <Image
      src={image.signed_url}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn(
        "chart-ink",
        image.is_composed ? "object-cover" : "object-contain",
      )}
    />
  ) : null;
  return (
    <span
      className={cn(
        "relative grid w-full place-items-center overflow-hidden bg-surface-raised [container-type:size]",
        className,
      )}
    >
      {image.is_composed ? (
        <span
          className="relative block overflow-hidden"
          style={{
            width: `min(100cqw, calc(100cqh * ${ratio}))`,
            aspectRatio: ratio,
          }}
        >
          {picture}
        </span>
      ) : (
        picture
      )}
    </span>
  );
}

/** Timeframe badge above a chart. The parent or `className` sets the height. */
export function ChartShot({
  image,
  alt,
  sizes,
  priority,
  className,
}: {
  image: ChartSource & Pick<TradeImage, "timeframe">;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const label = timeframeLabel(image.timeframe);
  return (
    <span
      className={cn(
        "flex min-h-0 w-full min-w-0 flex-col items-start gap-2 bg-surface-raised px-4 py-3.5",
        className,
      )}
    >
      {label ? <span className="timeframe-badge">{label}</span> : null}
      <ChartCanvas
        image={image}
        alt={alt}
        sizes={sizes}
        priority={priority}
        className="min-h-0 flex-1"
      />
    </span>
  );
}
