import { describe, expect, it } from "vitest";
import { visibleSourceRect } from "./chart-geometry";

const crop = { cropX: 0, cropY: 0, cropZoom: 1 };

describe("visibleSourceRect", () => {
  it("keeps the whole source, without margins, by default", () => {
    const rect = visibleSourceRect(1600, 800, crop, 4 / 3);
    expect(rect.x).toBeCloseTo(0);
    expect(rect.y).toBeCloseTo(0);
    expect(rect.width).toBeCloseTo(1600);
    expect(rect.height).toBeCloseTo(800);
    expect(rect.frameHeight).toBeCloseTo(2 / 3);
  });

  it("adds no margin when zoomed out", () => {
    const rect = visibleSourceRect(800, 600, { ...crop, cropZoom: 0.5 }, 4 / 3);
    expect(rect.width).toBeCloseTo(800);
    expect(rect.frameWidth).toBeCloseTo(0.5);
  });

  it("zooms around the centre", () => {
    const rect = visibleSourceRect(800, 600, { ...crop, cropZoom: 2 }, 4 / 3);
    expect(rect.x).toBeCloseTo(200);
    expect(rect.y).toBeCloseTo(150);
    expect(rect.width).toBeCloseTo(400);
  });

  it("applies offsets and trims", () => {
    const rect = visibleSourceRect(
      800,
      600,
      { ...crop, cropX: 10, trimLeft: 25, trimBottom: 50 },
      4 / 3,
    );
    expect(rect.x).toBeCloseTo(120);
    expect(rect.width).toBeCloseTo(600);
    expect(rect.height).toBeCloseTo(300);
  });

  it("refuses a chart moved out of its frame", () => {
    expect(() =>
      visibleSourceRect(800, 600, { ...crop, cropX: 150 }, 4 / 3),
    ).toThrow();
  });
});
