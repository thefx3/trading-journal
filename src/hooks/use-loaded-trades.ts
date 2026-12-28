"use client";

import { useRef, useState } from "react";
import { loadTrades } from "@/app/actions/feed";
import type { Trade } from "@/types/database";

/** Trades with their chart URLs, fetched once each when asked for. */
export function useLoadedTrades(initial: Trade[]) {
  const [loaded, setLoaded] = useState(
    () => new Map(initial.map((trade) => [trade.id, trade])),
  );
  const [failed, setFailed] = useState(false);
  const pending = useRef(new Set<string>());

  async function load(ids: string[]) {
    const missing = ids.filter(
      (id) => !loaded.has(id) && !pending.current.has(id),
    );
    if (!missing.length) return;
    for (const id of missing) pending.current.add(id);
    try {
      const trades = await loadTrades(missing);
      setLoaded(
        (current) =>
          new Map([
            ...current,
            ...trades.map((trade) => [trade.id, trade] as const),
          ]),
      );
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      for (const id of missing) pending.current.delete(id);
    }
  }

  return { loaded, failed, load };
}
