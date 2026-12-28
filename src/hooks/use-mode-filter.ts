"use client";

import { useUrlQuery } from "@/hooks/use-url-query";
import {
  DESKTOP_MODE,
  parseModeFilter,
  type ModeFilter,
} from "@/lib/trading/mode-filter";

/** The journal mode in the URL. `fallback` applies when the URL has none. */
export function useModeFilter(fallback: ModeFilter) {
  const { params, update } = useUrlQuery();
  const mode = parseModeFilter(params.get("mode"), fallback);
  const setMode = (next: ModeFilter) =>
    update(
      { mode: next === fallback ? undefined : next },
      // On mobile, "back" must leave the page instead of undoing a filter.
      fallback === DESKTOP_MODE ? "push" : "replace",
    );
  return [mode, setMode] as const;
}
