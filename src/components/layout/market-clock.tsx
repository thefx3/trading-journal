"use client";
import { useEffect, useMemo, useState } from "react";
import { SESSION_LABELS } from "@/lib/trading/config";
import { getTradingSession } from "@/lib/trading/sessions";
import type { JournalPreferences } from "@/lib/supabase/queries";

export type ClockPreferences = Pick<
  JournalPreferences,
  "timezone" | "timeFormat" | "showSeconds"
>;

/** Time in the user's timezone and the current New York trading session. */
export function MarketClock({
  timezone,
  timeFormat,
  showSeconds,
}: ClockPreferences) {
  const [now, setNow] = useState<Date | null>(null);
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: showSeconds ? "2-digit" : undefined,
        hour12: timeFormat === "12h",
      }),
    [showSeconds, timeFormat, timezone],
  );
  useEffect(() => {
    const initial = window.setTimeout(() => setNow(new Date()), 0);
    const timer = window.setInterval(
      () => setNow(new Date()),
      showSeconds ? 1000 : 30000,
    );
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [showSeconds]);
  const time = now ? formatter.format(now) : showSeconds ? "--:--:--" : "--:--";
  const session = now ? SESSION_LABELS[getTradingSession("NQ", now)] : null;
  return (
    <p
      title={timezone}
      className="flex items-baseline gap-2 whitespace-nowrap text-sm text-muted"
    >
      {session ? <span className="hidden xl:inline">{session}</span> : null}
      <time className="tabular-nums">{time}</time>
    </p>
  );
}
