import { describe, expect, it } from "vitest";
import type { Trade } from "../../types/database";
import {
  filterByMode,
  mobileModeHref,
  noTradeLabel,
  parseModeFilter,
  countedTrades,
  totalR,
  type ModeFilter,
} from "./mode-filter";

describe("mode filter", () => {
  it("falls back when the mode is missing or unknown", () => {
    expect(parseModeFilter(undefined, "live")).toBe("live");
    expect(parseModeFilter("invalid", "all")).toBe("all");
  });

  it.each(["live", "study", "practice", "all"] as const)(
    "accepts the %s mode",
    (mode) => {
      expect(parseModeFilter(mode, "live")).toBe(mode);
    },
  );

  it("keeps the trades of one mode, or all of them", () => {
    const trades = [
      { journal_mode: "live" },
      { journal_mode: "study" },
    ] as Trade[];
    expect(filterByMode(trades, "study")).toEqual([trades[1]]);
    expect(filterByMode(trades, "all")).toEqual(trades);
  });

  it("counts live trades only when every mode is shown", () => {
    const trades = [
      { journal_mode: "live", realized_r: -1 },
      { journal_mode: "study", realized_r: 3 },
      { journal_mode: "practice", realized_r: 2 },
    ] as Trade[];
    const result = (mode: ModeFilter) => totalR(countedTrades(trades, mode));
    expect(result("all")).toBe(-1);
    expect(result("live")).toBe(-1);
    expect(result("study")).toBe(3);
    expect(result("practice")).toBe(2);
    expect(totalR(countedTrades(trades.slice(1), "all"))).toBeUndefined();
  });

  it("adds decimals without leaving a tiny win", () => {
    const trades = [0.1, 0.2, -0.3].map((realized_r) => ({ realized_r }));
    expect(totalR(trades as Trade[])).toBe(0);
  });

  it("keeps live URLs clean and preserves other modes", () => {
    expect(mobileModeHref("/journal/2026-12-08", "live")).toBe(
      "/journal/2026-12-08",
    );
    expect(mobileModeHref("/journal/2026-12-08", "study")).toBe(
      "/journal/2026-12-08?mode=study",
    );
  });

  it("names an empty selection", () => {
    expect(noTradeLabel("study")).toBe("No study trade");
    expect(noTradeLabel("all")).toBe("No trade");
  });
});
