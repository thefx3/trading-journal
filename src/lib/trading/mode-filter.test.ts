import { describe, expect, it } from "vitest";
import type { Trade } from "../../types/database";
import {
  filterByMode,
  mobileModeHref,
  noTradeLabel,
  parseModeFilter,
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
