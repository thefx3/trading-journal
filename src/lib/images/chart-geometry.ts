type FrameCrop = {
  cropX: number;
  cropY: number;
  cropZoom: number;
  trimLeft?: number;
  trimRight?: number;
  trimTop?: number;
  trimBottom?: number;
};

/**
 * Part of the source visible in the crop editor frame, in source pixels, and
 * where it sits in that frame (0 to 1). The source is fitted inside the frame,
 * then zoomed around its centre, moved and trimmed.
 */
export function visibleSourceRect(
  sourceWidth: number,
  sourceHeight: number,
  crop: FrameCrop,
  frameRatio: number,
) {
  // Frame units: height 1, width `frameRatio`.
  const scale =
    Math.min(frameRatio / sourceWidth, 1 / sourceHeight) * crop.cropZoom;
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  const left = (frameRatio - width) / 2 + (crop.cropX / 100) * frameRatio;
  const top = (1 - height) / 2 + crop.cropY / 100;
  const x1 = Math.max(left, ((crop.trimLeft ?? 0) / 100) * frameRatio);
  const x2 = Math.min(
    left + width,
    (1 - (crop.trimRight ?? 0) / 100) * frameRatio,
  );
  const y1 = Math.max(top, (crop.trimTop ?? 0) / 100);
  const y2 = Math.min(top + height, 1 - (crop.trimBottom ?? 0) / 100);
  if (x2 - x1 < scale || y2 - y1 < scale)
    throw new Error("The chart is outside its frame");
  return {
    x: (x1 - left) / scale,
    y: (y1 - top) / scale,
    width: (x2 - x1) / scale,
    height: (y2 - y1) / scale,
    frameX: x1 / frameRatio,
    frameY: y1,
    frameWidth: (x2 - x1) / frameRatio,
    frameHeight: y2 - y1,
  };
}
