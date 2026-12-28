import type { Trade } from "@/types/database";
import { JOURNAL_MODES, SESSION_LABELS } from "./config";

/** "+2.5R", "−1R", "0R". The display only: never feed it back into a total. */
export function formatR(value: number, maximumDigits = 1) {
  const rounded = Number(value.toFixed(maximumDigits));
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${Math.abs(rounded)}R`;
}

export function capitalize(value: string) {
  return `${value[0]?.toUpperCase() ?? ""}${value.slice(1)}`;
}

/** "1 trade", "2 trades". */
export function countLabel(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

/** "Short, Asia". The mode is added when the trade is not live. */
export function tradeSummary(
  trade: Pick<Trade, "direction" | "session" | "journal_mode">,
) {
  return [
    trade.direction ? capitalize(trade.direction) : null,
    SESSION_LABELS[trade.session],
    trade.journal_mode === "live"
      ? null
      : JOURNAL_MODES[trade.journal_mode].label,
  ]
    .filter(Boolean)
    .join(", ");
}
