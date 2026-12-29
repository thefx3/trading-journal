import { describe, expect, it } from "vitest";
import {
  existingImageMetaSchema,
  imageMetaSchema,
  removedImageIdsSchema,
  tradeSchema,
} from "./trade";

const baseTrade = {
  instrumentId: "550e8400-e29b-41d4-a716-446655440000",
  instrumentSymbol: "GC",
  journalMode: "live",
  tradeDate: "2026-08-10",
  timezone: "Europe/Paris",
  direction: "long",
  realizedR: "2",
  setupValidity: "valid",
  executionQuality: "good",
  executionError: "",
  session: "new_york_am",
  notes: "",
};

describe("tradeSchema", () => {
  it("accepts a complete live trade", () => {
    expect(tradeSchema.safeParse(baseTrade).success).toBe(true);
  });

  it("uses the same required fields for Study and Practice", () => {
    const result = tradeSchema.safeParse({
      ...baseTrade,
      journalMode: "study",
      direction: "",
      realizedR: "",
    });
    expect(result.success).toBe(false);
  });

  it("requires a reason for bad execution", () => {
    const result = tradeSchema.safeParse({
      ...baseTrade,
      executionQuality: "bad",
      executionError: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a good execution on an invalid opportunity", () => {
    const result = tradeSchema.safeParse({
      ...baseTrade,
      setupValidity: "invalid",
      executionQuality: "good",
    });
    expect(result.success).toBe(false);
  });
});

describe("imageMetaSchema", () => {
  const image = {
    contextId: "5f4dcc3b-5aa7-4e15-8f8e-a7f3b18d2601",
    imageType: "setup",
    timeframe: "5min",
    instrumentSymbol: "GC",
    capturePreset: "standard",
    isComposed: true,
    cropX: 0,
    cropY: 0,
    cropWidth: 100,
    cropHeight: 100,
    cropZoom: 1,
    cropRotation: 0,
    aspectRatio: "4:3",
  };

  it("accepts five composed charts", () => {
    expect(
      imageMetaSchema.safeParse(Array.from({ length: 5 }, () => image)).success,
    ).toBe(true);
  });

  it("rejects more than five charts", () => {
    expect(
      imageMetaSchema.safeParse(Array.from({ length: 6 }, () => image)).success,
    ).toBe(false);
  });

  it("keeps older trades with six charts editable", () => {
    const existing = { ...image, id: image.contextId };
    expect(
      existingImageMetaSchema.safeParse(
        Array.from({ length: 6 }, () => existing),
      ).success,
    ).toBe(true);
  });

  it("preserves a chart zoomed out inside its final frame", () => {
    const result = imageMetaSchema.parse([{ ...image, cropZoom: 0.5 }]);
    expect(result[0]?.cropZoom).toBe(0.5);
  });
});

describe("removedImageIdsSchema", () => {
  it("reads the charts to delete", () => {
    const id = baseTrade.instrumentId;
    expect(removedImageIdsSchema.parse("[]")).toEqual([]);
    expect(removedImageIdsSchema.parse(JSON.stringify([id]))).toEqual([id]);
  });

  it("refuses anything else", () => {
    for (const value of ["", "[", "null", '["1"]', "{}"])
      expect(removedImageIdsSchema.safeParse(value).success).toBe(false);
  });
});
