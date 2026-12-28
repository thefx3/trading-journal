const MAX_DIMENSION = 2560;
const WEBP_QUALITY = 0.95;
const EDITABLE_WEBP_QUALITY = 0.98;
const MINIMUM_SAVING_RATIO = 0.12;

function webpName(name: string) {
  const dot = name.lastIndexOf(".");
  return `${dot > 0 ? name.slice(0, dot) : name}.webp`;
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", WEBP_QUALITY),
  );
}

export async function extractCapturedChart(
  file: File,
  preset: "standard" | "wide",
): Promise<File> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    const chartRatio = preset === "wide" ? 16 / 9 : 4 / 3;
    const chartWidth = bitmap.width;
    const chartHeight = Math.min(
      bitmap.height,
      Math.round(chartWidth / chartRatio),
    );
    const sourceY = Math.max(0, Math.round((bitmap.height - chartHeight) / 2));
    const canvas = document.createElement("canvas");
    canvas.width = chartWidth;
    canvas.height = chartHeight;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Canvas is unavailable");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, chartWidth, chartHeight);
    context.drawImage(
      bitmap,
      0,
      sourceY,
      chartWidth,
      chartHeight,
      0,
      0,
      chartWidth,
      chartHeight,
    );
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) =>
          value
            ? resolve(value)
            : reject(new Error("Could not extract captured chart")),
        "image/webp",
        EDITABLE_WEBP_QUALITY,
      ),
    );
    return new File([blob], webpName(file.name), {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}

export async function optimizeTradeChart(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function") return file;
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return file;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvasToBlob(canvas);
    if (!blob || blob.size >= file.size * (1 - MINIMUM_SAVING_RATIO))
      return file;
    return new File([blob], webpName(file.name), {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}
