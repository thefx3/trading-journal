import type { JournalMode, TradingSession } from "@/types/database";

export const JOURNAL_MODES: Record<JournalMode, { label: string }> = {
  live: { label: "Live" },
  study: { label: "Study" },
  practice: { label: "Practice" },
};

export function normalizeJournalMode(value: unknown): JournalMode {
  return value === "study" || value === "practice" ? value : "live";
}

/** Charts of a trade. Older trades can have six: they stay editable. */
export const MAX_CHARTS = 5;

export const TIMEFRAMES = [
  "1M",
  "1W",
  "1D",
  "7H",
  "6H",
  "4H",
  "90min",
  "1H",
  "30min",
  "15min",
  "5min",
  "3min",
  "1min",
] as const;
const TIMEFRAME_PRIORITY = new Map<string, number>(
  TIMEFRAMES.map((timeframe, index) => [timeframe.toLowerCase(), index]),
);
export function isKnownTimeframe(timeframe: string) {
  return TIMEFRAME_PRIORITY.has(timeframe.toLowerCase());
}
export function compareTimeframesDescending(a: string, b: string) {
  return (
    (TIMEFRAME_PRIORITY.get(a.toLowerCase()) ?? TIMEFRAMES.length) -
    (TIMEFRAME_PRIORITY.get(b.toLowerCase()) ?? TIMEFRAMES.length)
  );
}
export const SESSION_LABELS: Record<TradingSession, string> = {
  asia: "Asia",
  london: "London",
  new_york_am: "New York AM",
  new_york_lunch: "New York Lunch",
  new_york_pm: "New York PM",
  other: "Other",
};
