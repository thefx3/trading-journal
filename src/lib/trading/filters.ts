import type { Trade, TradeResult } from "@/types/database";
import { TIMEFRAMES } from "./config";
type ResultFilter = "win" | "loss" | "be";
function matchesR(
  value: number | null,
  result: TradeResult | null,
  filter: ResultFilter,
) {
  if (value == null) return false;
  if (filter === "win") return value > 0;
  if (filter === "loss") return value < 0;
  return value === 0 && result !== "open";
}
export function matchesResultFilter(trade: Trade, filter?: string) {
  if (!filter) return true;
  if (filter !== "win" && filter !== "loss" && filter !== "be") return true;
  return matchesR(
    trade.realized_r == null ? null : Number(trade.realized_r),
    trade.result,
    filter,
  );
}

const TIMEFRAME_BY_KEY = new Map(
  TIMEFRAMES.map((timeframe) => [timeframe.toLowerCase(), timeframe]),
);
type Timeframe = (typeof TIMEFRAMES)[number];

export function parseTimeframeFilter(value?: string) {
  if (!value) return [];
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => TIMEFRAME_BY_KEY.get(item.trim().toLowerCase()))
        .filter((item): item is Timeframe => item !== undefined),
    ),
  ];
}

/** URL keys of the trade filters, as shown on the Trades and Journal pages. */
export type TradeFilters = Partial<
  Record<
    | "mode"
    | "instrument"
    | "direction"
    | "result"
    | "session"
    | "validity"
    | "execution"
    | "timeframes"
    | "dateRange"
    | "dateValue",
    string
  >
>;

const DATE_LENGTHS: Record<string, number> = { day: 10, month: 7, year: 4 };

export function filterTrades(trades: Trade[], filters: TradeFilters) {
  const timeframes = parseTimeframeFilter(filters.timeframes);
  const dateLength = DATE_LENGTHS[filters.dateRange ?? "day"] ?? 10;
  // A date being typed is ignored until it is complete.
  const date =
    filters.dateValue?.length === dateLength ? filters.dateValue : undefined;
  return trades.filter(
    (trade) =>
      (!filters.mode ||
        filters.mode === "all" ||
        trade.journal_mode === filters.mode) &&
      (!filters.instrument || trade.instrument.symbol === filters.instrument) &&
      (!filters.direction || trade.direction === filters.direction) &&
      (!filters.session || trade.session === filters.session) &&
      (!filters.validity || trade.setup_validity === filters.validity) &&
      (!filters.execution || trade.execution_quality === filters.execution) &&
      matchesResultFilter(trade, filters.result) &&
      matchesTimeframeFilter(trade, timeframes) &&
      (!date || trade.trade_date.startsWith(date)),
  );
}

export function matchesTimeframeFilter(
  trade: Trade,
  selected: readonly string[],
) {
  if (!selected.length) return true;
  const available = new Set(
    trade.images.map((image) => image.timeframe.toLowerCase()),
  );
  return selected.every((timeframe) => available.has(timeframe.toLowerCase()));
}
