"use client";

import { useEffect, useSyncExternalStore } from "react";
import { CALENDAR_RESULTS_COOKIE as NAME } from "@/lib/calendar-results";

const YEAR = 365 * 24 * 3600;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const read = () => document.cookie.split("; ").includes(`${NAME}=1`);
function write(on: boolean) {
  document.cookie = `${NAME}=1; path=/; max-age=${on ? YEAR : 0}; samesite=lax`;
  listeners.forEach((listener) => listener());
}

/**
 * Results only, or charts too: remembered on this device. A cookie, so that
 * the server draws the right view at once. `initial` is what it read.
 */
export function useCalendarResults(initial: boolean) {
  const on = useSyncExternalStore(subscribe, read, () => initial);
  useEffect(() => {
    // Safari forgets it after 7 days: each visit starts them again.
    if (on) write(true);
  }, [on]);
  return [on, write] as const;
}
