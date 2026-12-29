import type { JournalMode, Trade } from "@/types/database";

export type ModeFilter = JournalMode | "all";

export const MODE_FILTERS: readonly { value: ModeFilter; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "study", label: "Study" },
  { value: "practice", label: "Practice" },
  { value: "all", label: "All" },
];

/** The desktop pages open on every mode, the mobile feed on live trades. */
export const DESKTOP_MODE: ModeFilter = "all";
export const MOBILE_MODE: ModeFilter = "live";

export function parseModeFilter(
  value: unknown,
  fallback: ModeFilter,
): ModeFilter {
  return MODE_FILTERS.find((mode) => mode.value === value)?.value ?? fallback;
}

export function filterByMode(trades: Trade[], mode: ModeFilter) {
  return mode === "all"
    ? trades
    : trades.filter((trade) => trade.journal_mode === mode);
}

/**
 * The trades behind a result. Modes are never added together: with every mode
 * shown, only live trades count.
 */
export function countedTrades(trades: Trade[], mode: ModeFilter) {
  return filterByMode(trades, mode === "all" ? "live" : mode);
}

/** The R of some trades, or undefined without any. */
export function totalR(trades: Trade[]) {
  if (!trades.length) return;
  const sum = trades.reduce((r, trade) => r + Number(trade.realized_r ?? 0), 0);
  // 0.1 + 0.2 - 0.3 must be break-even, not a tiny win.
  return Number(sum.toFixed(6));
}

export function mobileModeHref(pathname: string, mode: ModeFilter) {
  return mode === MOBILE_MODE ? pathname : `${pathname}?mode=${mode}`;
}

/** "No live trade", "No trade". */
export function noTradeLabel(mode: ModeFilter) {
  return mode === "all" ? "No trade" : `No ${mode} trade`;
}
