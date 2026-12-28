import { describe, expect, it } from "vitest";
import {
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
