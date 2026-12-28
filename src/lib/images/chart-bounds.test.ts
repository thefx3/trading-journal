import { describe, expect, it } from "vitest";
import {
  bandlessBounds,
  drawnBounds,
  FULL_BOUNDS,
  nestBounds,
} from "./chart-bounds";

function page(width: number, height: number, ink: [number, number][]) {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (const [x, y] of ink)
    pixels.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
  return drawnBounds(pixels, width, height);
}

describe("drawnBounds", () => {
  it("keeps every drawn pixel and drops the blank space around", () => {
    const bounds = page(100, 100, [
      [20, 30],
      [79, 69],
    ]);
    expect(bounds.x).toBeCloseTo(0.188);
    expect(bounds.y).toBeCloseTo(0.288);
    expect(bounds.x + bounds.width).toBeCloseTo(0.812);
    expect(bounds.y + bounds.height).toBeCloseTo(0.712);
  });

  it("keeps the whole image when it is drawn up to its edges", () => {
    const bounds = page(100, 100, [
      [0, 0],
      [99, 99],
    ]);
    expect(bounds).toEqual(FULL_BOUNDS);
  });

  it("keeps a blank image as it is and limits a tiny drawing", () => {
    expect(page(10, 10, [])).toEqual(FULL_BOUNDS);
    const bounds = page(100, 100, [[99, 50]]);
    expect(bounds.width).toBeCloseTo(0.3);
    expect(bounds.x + bounds.width).toBeCloseTo(1);
  });
});

describe("bandlessBounds", () => {
  it("removes the bands above and below a chart", () => {
    const bounds = bandlessBounds(1, 4 / 3);
    expect(bounds.width).toBe(1);
    expect(bounds.y).toBeCloseTo(0.125);
    expect(bounds.height).toBeCloseTo(0.75);
  });

  it("nests bounds", () => {
    const nested = nestBounds(bandlessBounds(1, 4 / 3), {
      x: 0.5,
      y: 0,
      width: 0.5,
      height: 1,
    });
    expect(nested.x).toBeCloseTo(0.5);
    expect(nested.y).toBeCloseTo(0.125);
    expect(nested.height).toBeCloseTo(0.75);
  });
});
