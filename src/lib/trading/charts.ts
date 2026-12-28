import { format, parseISO } from "date-fns";
import type { TradeImage } from "../../types/database";
import { compareTimeframesDescending, isKnownTimeframe } from "./config";

type OrderableChart = Pick<TradeImage, "timeframe" | "image_type" | "context">;

const LONG_UNITS: Record<string, string> = {
  M: "month",
  W: "week",
  D: "day",
  H: "h",
};

/** "15min" → "15 min", "1D" → "1 day". Retired timeframes have no label. */
export function timeframeLabel(timeframe: string) {
  if (!isKnownTimeframe(timeframe)) return "";
  const [, count, unit] = /^(\d+)(.+)$/.exec(timeframe)!;
  return `${count} ${LONG_UNITS[unit] ?? unit.toLowerCase()}`;
}

function isEntryChart(image: OrderableChart) {
  return (image.context?.legacy_type ?? image.image_type) === "entry";
}

/**
 * Highest to lowest timeframe, with the main chart (the entry) always last.
 * The main chart has the lowest known timeframe; on a tie, the "Entry" context
 * wins.
 */
export function orderTradeCharts<T extends OrderableChart>(images: T[]): T[] {
  const sorted = images.toSorted((a, b) =>
    compareTimeframesDescending(a.timeframe, b.timeframe),
  );
  const lowest = sorted.findLast((image) => isKnownTimeframe(image.timeframe));
  if (!lowest) return sorted;
  const candidates = sorted.filter(
    (image) =>
      compareTimeframesDescending(image.timeframe, lowest.timeframe) === 0,
  );
  const main = candidates.findLast(isEntryChart) ?? lowest;
  return [...sorted.filter((image) => image !== main), main];
}

/** The entry chart, or the only one there is. */
export function mainChart<T extends OrderableChart>(images: T[]) {
  return orderTradeCharts(images).at(-1);
}

export function chartAlt(symbol: string, timeframe: string, date: string) {
  return `${[symbol, timeframeLabel(timeframe), "chart"].filter(Boolean).join(" ")}, ${format(parseISO(date), "d MMM yyyy")}`;
}

export function outcomeOf(realizedR: number): "win" | "loss" | "be" {
  return realizedR > 0 ? "win" : realizedR < 0 ? "loss" : "be";
}
