import { describe, expect, it } from "vitest";
import { fetchAll } from "./fetch-all";

/** A table of `total` rows on a server that returns at most `limit` of them. */
function table(total: number, limit = 1000) {
  const requests: [number, number][] = [];
  const page = async (from: number, to: number) => {
    requests.push([from, to]);
    const end = Math.min(total, to + 1, from + limit);
    return {
      data: Array.from({ length: Math.max(0, end - from) }, (_, i) => from + i),
      error: null,
      count: total,
    };
  };
  return { page, requests };
}
const numbers = (length: number) => Array.from({ length }, (_, i) => i);

describe("fetchAll", () => {
  it("asks once when everything fits", async () => {
    for (const total of [0, 3, 1000]) {
      const { page, requests } = table(total);
      expect(await fetchAll(page)).toEqual(numbers(total));
      expect(requests).toHaveLength(1);
    }
  });

  it("reads past the server limit, in order", async () => {
    const { page, requests } = table(2500);
    expect(await fetchAll(page)).toEqual(numbers(2500));
    expect(requests).toHaveLength(3);
  });

  it("follows a lower server limit", async () => {
    expect(await fetchAll(table(230, 100).page)).toEqual(numbers(230));
  });

  it("fails rather than returning a part of the rows", async () => {
    const error = new Error("down");
    await expect(
      fetchAll(async () => ({ data: null, error, count: null })),
    ).rejects.toBe(error);
    await expect(
      fetchAll(async (from) => ({
        data: from ? [] : [1],
        error: null,
        count: 2,
      })),
    ).rejects.toThrow("Some rows");
  });
});
