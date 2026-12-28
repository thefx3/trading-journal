import { describe, expect, it } from "vitest";
import type { ImageType, TradeImage } from "../../types/database";
import {
  chartAlt,
  mainChart,
  orderTradeCharts,
  timeframeLabel,
} from "./charts";

function chart(timeframe: string, image_type: ImageType = "setup") {
  return { timeframe, image_type } as TradeImage;
}
const order = (...charts: TradeImage[]) =>
  orderTradeCharts(charts).map((image) => image.timeframe);

describe("orderTradeCharts", () => {
  it("goes from the highest to the lowest timeframe", () => {
    expect(order(chart("1min"), chart("4H"), chart("15min"))).toEqual([
      "4H",
      "15min",
      "1min",
    ]);
  });

  it("prefers the Entry context when the lowest timeframe is shared", () => {
    const entry = chart("1min", "entry");
    const exit = chart("1min", "exit");
    expect(orderTradeCharts([entry, exit]).at(-1)).toBe(entry);
  });

  it("never makes a retired timeframe the main chart", () => {
    expect(order(chart("Other"), chart("4H"), chart("5min")).at(-1)).toBe(
      "5min",
    );
    expect(order(chart("Other"))).toEqual(["Other"]);
  });

  it("handles a trade without charts", () => {
    expect(orderTradeCharts([])).toEqual([]);
    expect(mainChart([])).toBeUndefined();
  });
});

describe("chart labels", () => {
  it("spells out units and keeps the month distinct from the minute", () => {
    expect(
      ["4H", "15min", "1min", "1M", "1D", "Other"].map(timeframeLabel),
    ).toEqual(["4 h", "15 min", "1 min", "1 month", "1 day", ""]);
  });

  it("describes a chart", () => {
    expect(chartAlt("MGC", "4H", "2026-12-28")).toBe(
      "MGC 4 h chart, 28 Dec 2026",
    );
  });
});
