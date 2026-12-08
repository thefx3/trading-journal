"use client";

import { useCallback, useState } from "react";
import type { MobileMode } from "@/lib/trading/mobile";

export function useMobileMode(initialMode: MobileMode) {
  const [mode, setMode] = useState(initialMode);
  const changeMode = useCallback((nextMode: MobileMode) => {
    setMode(nextMode);
    const url = new URL(window.location.href);
    if (nextMode === "live") url.searchParams.delete("mode");
    else url.searchParams.set("mode", nextMode);
    window.history.replaceState(null, "", url);
  }, []);
  return [mode, changeMode] as const;
}
