import { describe, expect, it } from "vitest";
import {
  filterTrades,
  matchesResultFilter,
  matchesTimeframeFilter,
  parseTimeframeFilter,
} from "./filters";
import { compareTimeframesDescending } from "./config";
import type { Trade } from "../../types/database";

function tradeWithTimeframes(...timeframes: string[]) {
  return { images: timeframes.map((timeframe) => ({ timeframe })) } as Trade;
}

describe("timeframe filters", () => {
  it("normalizes, validates and deduplicates URL values", () => {
    expect(parseTimeframeFilter("1h,30MIN,1H,invalid")).toEqual([
      "1H",
      "30min",
    ]);
  });

  it("matches every selected timeframe, not merely one", () => {
    const trade = tradeWithTimeframes("1H", "30min", "5min");
    expect(matchesTimeframeFilter(trade, ["1H"])).toBe(true);
    expect(matchesTimeframeFilter(trade, ["1H", "30min"])).toBe(true);
    expect(matchesTimeframeFilter(trade, ["1H", "15min"])).toBe(false);
  });

  it("keeps one-minute and one-month charts distinct", () => {
    const trade = tradeWithTimeframes("1min");
    expect(matchesTimeframeFilter(trade, parseTimeframeFilter("1MIN"))).toBe(
      true,
    );
    expect(matchesTimeframeFilter(trade, parseTimeframeFilter("1M"))).toBe(
      false,
    );
    expect(
      ["1min", "5min", "1M", "3min"].sort(compareTimeframesDescending),
    ).toEqual(["1M", "5min", "3min", "1min"]);
  });

  it("does not filter when nothing is selected", () => {
    expect(matchesTimeframeFilter(tradeWithTimeframes(), [])).toBe(true);
  });
});

describe("filterTrades", () => {
  const trade = (values: object) =>
    ({
      trade_date: "2026-12-28",
      journal_mode: "live",
      direction: "short",
      session: "asia",
      setup_validity: "valid",
      execution_quality: "good",
      realized_r: 2,
      result: "win",
      instrument: { symbol: "MGC" },
      images: [{ timeframe: "4H" }, { timeframe: "1min" }],
      ...values,
    }) as unknown as Trade;
  const base = trade({});

  it.each([
    [{ mode: "study" }, { journal_mode: "study" }],
    [{ instrument: "MNQ" }, { instrument: { symbol: "MNQ" } }],
    [{ direction: "long" }, { direction: "long" }],
    [{ session: "london" }, { session: "london" }],
    [{ validity: "invalid" }, { setup_validity: "invalid" }],
    [{ execution: "bad" }, { execution_quality: "bad" }],
    [{ result: "loss" }, { realized_r: -1, result: "loss" }],
    [{ timeframes: "1D" }, { images: [{ timeframe: "1D" }] }],
    [{ dateValue: "2026-12-14" }, { trade_date: "2026-12-14" }],
    [
      { dateRange: "month", dateValue: "2026-11" },
      { trade_date: "2026-11-30" },
    ],
    [{ dateRange: "year", dateValue: "2025" }, { trade_date: "2025-01-02" }],
  ])("applies %o", (filters, values) => {
    const match = trade(values);
    expect(filterTrades([base, match], filters)).toEqual([match]);
  });

  it("combines filters", () => {
    expect(
      filterTrades([base], { instrument: "MGC", timeframes: "4H,1min" }),
    ).toEqual([base]);
    expect(
      filterTrades([base], { instrument: "MGC", direction: "long" }),
    ).toEqual([]);
  });

  it("ignores empty filters, all modes and an incomplete date", () => {
    expect(
      filterTrades([base], { mode: "all", result: "", dateValue: "2025" }),
    ).toEqual([base]);
  });
});

describe("result filters", () => {
  it("filters recorded trades by realized outcome", () => {
    const trade = {
      trade_status: "taken",
      realized_r: 2,
      result: "win",
      journal_mode: "live",
      study_entries: [],
    } as unknown as Trade;
    expect(matchesResultFilter(trade, "win")).toBe(true);
  });
});
