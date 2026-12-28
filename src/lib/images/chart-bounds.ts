/** A part of an image, each value between 0 and 1. */
export type Bounds = { x: number; y: number; width: number; height: number };

export const FULL_BOUNDS: Bounds = { x: 0, y: 0, width: 1, height: 1 };

/** Lighter than this, a pixel is background (or compression noise). */
const WHITE = 250;
/** White space kept around the drawing. */
const MARGIN = 0.012;
/** A tiny drawing is not enlarged without limit. */
const MIN_SIZE = 0.3;

/**
 * The part of a chart that is drawn on, without the white space around it.
 * `pixels` are RGBA. Only blank rows and columns are left out.
 */
export function drawnBounds(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Bounds {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (
        pixels[i + 3] === 0 ||
        (pixels[i] >= WHITE && pixels[i + 1] >= WHITE && pixels[i + 2] >= WHITE)
      )
        continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  if (right < 0) return FULL_BOUNDS;
  const horizontal = span(left / width, (right + 1) / width);
  const vertical = span(top / height, (bottom + 1) / height);
  return {
    x: horizontal.start,
    y: vertical.start,
    width: horizontal.size,
    height: vertical.size,
  };
}

/** Adds the margin and the minimum size, without leaving the image. */
function span(start: number, end: number) {
  const size = Math.min(1, Math.max(end - start + 2 * MARGIN, MIN_SIZE));
  const centered = (start + end - size) / 2;
  return { start: Math.min(Math.max(centered, 0), 1 - size), size };
}

/**
 * The chart of a file stored with a title and a date in white bands: the
 * largest centred part that has the ratio of the chart.
 */
export function bandlessBounds(imageRatio: number, chartRatio: number): Bounds {
  const width = Math.min(1, chartRatio / imageRatio);
  const height = Math.min(1, imageRatio / chartRatio);
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}

/** `inner` is relative to `outer`; the result is relative to the image. */
export function nestBounds(outer: Bounds, inner: Bounds): Bounds {
  return {
    x: outer.x + inner.x * outer.width,
    y: outer.y + inner.y * outer.height,
    width: inner.width * outer.width,
    height: inner.height * outer.height,
  };
}
