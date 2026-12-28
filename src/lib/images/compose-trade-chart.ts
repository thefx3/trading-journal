import type { CropState } from "@/components/trades/image-crop-editor";
import { visibleSourceRect } from "./chart-geometry";
export type ChartPreset = "standard" | "wide";
const PRESETS = {
  standard: { captureRatio: 4 / 3, width: 1200, height: 1200 },
  wide: { captureRatio: 16 / 9, width: 1200, height: 900 },
} as const;
const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1920;

async function renderChart(
  source: File,
  size: (bitmap: ImageBitmap) => { width: number; height: number },
  draw: (context: CanvasRenderingContext2D, bitmap: ImageBitmap) => void,
) {
  const bitmap = await createImageBitmap(source, {
    imageOrientation: "from-image",
  });
  try {
    const canvas = document.createElement("canvas");
    const { width, height } = size(bitmap);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    draw(context, bitmap);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) =>
          value ? resolve(value) : reject(new Error("Could not render chart")),
        "image/webp",
        0.9,
      ),
    );
    return new File([blob], "chart.webp", {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
  }
}

/** Cuts the framed area out of the source: no title, no date, no margins. */
export async function cropTradeChart(
  source: File,
  crop: CropState,
  presetId: ChartPreset,
) {
  const ratio = PRESETS[presetId].captureRatio;
  const rectOf = (bitmap: ImageBitmap) =>
    visibleSourceRect(bitmap.width, bitmap.height, crop, ratio);
  const sizeOf = (bitmap: ImageBitmap) => {
    const rect = rectOf(bitmap);
    const scale = Math.min(1, MAX_WIDTH / rect.width, MAX_HEIGHT / rect.height);
    return {
      width: Math.max(1, Math.round(rect.width * scale)),
      height: Math.max(1, Math.round(rect.height * scale)),
    };
  };
  return renderChart(source, sizeOf, (context, bitmap) => {
    const rect = rectOf(bitmap);
    const { width, height } = sizeOf(bitmap);
    context.drawImage(
      bitmap,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      width,
      height,
    );
  });
}

/**
 * Reframes a chart stored with `is_composed`. The stored file must keep its
 * bands, because the display hides them; they are left blank.
 */
export async function recomposeTradeChart(
  source: File,
  crop: CropState,
  presetId: ChartPreset,
) {
  const preset = PRESETS[presetId];
  const chartHeight = preset.width / preset.captureRatio;
  const bandHeight = (preset.height - chartHeight) / 2;
  return renderChart(
    source,
    () => preset,
    (context, bitmap) => {
      const rect = visibleSourceRect(
        bitmap.width,
        bitmap.height,
        crop,
        preset.captureRatio,
      );
      context.drawImage(
        bitmap,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        rect.frameX * preset.width,
        bandHeight + rect.frameY * chartHeight,
        rect.frameWidth * preset.width,
        rect.frameHeight * chartHeight,
      );
    },
  );
}
