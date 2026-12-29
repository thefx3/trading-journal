"use client";

import Image from "next/image";
import { useState } from "react";
import {
  bandlessBounds,
  drawnBounds,
  FULL_BOUNDS,
  nestBounds,
  type Bounds,
} from "@/lib/images/chart-bounds";
import { cn } from "@/lib/utils";
import type { TradeImage } from "@/types/database";

type ChartSource = Pick<TradeImage, "is_composed" | "capture_preset"> & {
  signed_url?: string | null;
};
type Fit = { bounds: Bounds; imageRatio: number };

const MEASURE_WIDTH = 800;
/** Charts already measured, by address without its changing signature. */
const measured = new Map<string, Fit>();
const cacheKey = (url: string) => url.split("?")[0]!;

/** To call when the file at this address is about to be replaced. */
export function forgetChart(url: string) {
  measured.delete(cacheKey(url));
}

/** Finds the chart in its image: no title band, no white space around. */
function measure(element: HTMLImageElement, chart: ChartSource): Fit {
  const { naturalWidth, naturalHeight } = element;
  const imageRatio = naturalWidth / naturalHeight;
  const visible = chart.is_composed
    ? bandlessBounds(
        imageRatio,
        chart.capture_preset === "wide" ? 16 / 9 : 4 / 3,
      )
    : FULL_BOUNDS;
  try {
    const width = MEASURE_WIDTH;
    const height = Math.max(
      1,
      Math.round((width * visible.height) / (visible.width * imageRatio)),
    );
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    // The whole image is drawn, larger than the canvas: source coordinates are
    // unreliable for an image chosen from a `srcset`.
    const drawnWidth = width / visible.width;
    const drawnHeight = height / visible.height;
    context.drawImage(
      element,
      -visible.x * drawnWidth,
      -visible.y * drawnHeight,
      drawnWidth,
      drawnHeight,
    );
    const { data } = context.getImageData(0, 0, width, height);
    return {
      bounds: nestBounds(visible, drawnBounds(data, width, height)),
      imageRatio,
    };
  } catch {
    // The pixels cannot be read: show the chart with its white space.
    return { bounds: visible, imageRatio };
  }
}

/**
 * A chart as large as its parent allows, never cropped, without its white
 * background. The blank space around the drawing is left out, as well as the
 * title and date bands of files stored with `is_composed`.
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
  /** Allow for the enlargement: more than the width of the parent. */
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const url = image.signed_url;
  const key = url ? cacheKey(url) : "";
  const [current, setCurrent] = useState<{ key: string; fit: Fit }>();
  const fit = current?.key === key ? current.fit : measured.get(key);
  const ratio = fit
    ? (fit.imageRatio * fit.bounds.width) / fit.bounds.height
    : undefined;
  return (
    <span
      className={cn(
        "relative grid w-full place-items-center overflow-hidden bg-background [container-type:size]",
        className,
      )}
    >
      {url ? (
        <span
          className="relative block overflow-hidden"
          style={
            ratio
              ? {
                  width: `min(100cqw, calc(100cqh * ${ratio}))`,
                  aspectRatio: ratio,
                }
              : { width: "100cqw", height: "100cqh" }
          }
        >
          {/* Next.js does not allow a "fill" image to be resized: its frame is. */}
          <span
            className="absolute block"
            // Hidden until measured, so that it does not change size on screen.
            style={
              fit
                ? {
                    width: `${100 / fit.bounds.width}%`,
                    height: `${100 / fit.bounds.height}%`,
                    left: `${(-100 * fit.bounds.x) / fit.bounds.width}%`,
                    top: `${(-100 * fit.bounds.y) / fit.bounds.height}%`,
                  }
                : { inset: 0, visibility: "hidden" }
            }
          >
            <Image
              src={url}
              alt={alt}
              fill
              sizes={sizes}
              priority={priority}
              onLoad={(event) => {
                // The same chart can be on screen twice: each one must be shown.
                const next =
                  measured.get(key) ?? measure(event.currentTarget, image);
                measured.set(key, next);
                setCurrent({ key, fit: next });
              }}
              className="chart-ink object-contain"
            />
          </span>
        </span>
      ) : null}
    </span>
  );
}
