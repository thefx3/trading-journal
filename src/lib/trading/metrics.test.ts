import { describe, expect, it } from "vitest";
import {
  calculateMetrics,
  calculateMonthlyR,
  calculateWeeklyOverview,
} from "./metrics";
import type { Trade } from "@/types/database";

function occurrence(overrides: Partial<Trade>): Trade {
  return {
    id: crypto.randomUUID(),
    trade_date: "2026-09-02",
    direction: "long",
    result: "win",
    realized_r: 2,
    journal_mode: "live",
    session: "london",
    notes: null,
    setup_validity: "valid",
    execution_quality: "good",
    execution_error: null,
    created_at: "",
    instrument: { symbol: "NQ" },
    images: [],
    ...overrides,
  };
}

describe("performance metrics", () => {
  it("calculates recorded trade performance", () => {
    const trades = [
      occurrence({}),
      occurrence({
        result: "loss",
        realized_r: -1,
      }),
    ];
    expect(calculateMetrics(trades)).toMatchObject({
      total: 2,
      wins: 1,
      losses: 1,
      totalR: 1,
    });
  });

  it("builds the current weekly recap from live trades only", () => {
    const trades = [
      occurrence({ trade_date: "2026-09-07", realized_r: 2 }),
      occurrence({ trade_date: "2026-09-08", result: "loss", realized_r: -1 }),
      occurrence({ trade_date: "2026-09-08", result: "win", realized_r: 3 }),
      occurrence({
        trade_date: "2026-09-09",
        journal_mode: "practice",
        realized_r: 9,
      }),
    ];
    expect(calculateWeeklyOverview(trades, "2026-09-09")).toEqual({
      cumulativeR: 4,
      daysTraded: 2,
      greenDays: 2,
      averagePerDay: 2,
      bestDay: 2,
    });
  });
});

describe("calculateMonthlyR", () => {
  it("totals each month and mode separately", () => {
    expect(
      calculateMonthlyR([
        occurrence({ trade_date: "2026-12-28", realized_r: 2 }),
        occurrence({ trade_date: "2026-12-14", realized_r: -1 }),
        occurrence({
          trade_date: "2026-12-14",
          realized_r: 3,
          journal_mode: "study",
        }),
        occurrence({ trade_date: "2026-11-30", realized_r: null }),
      ]),
    ).toEqual({
      "2026-12": { live: 1, study: 3, practice: 0 },
      "2026-11": { live: 0, study: 0, practice: 0 },
    });
  });
});
