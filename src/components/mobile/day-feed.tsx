"use client";

import { format, parseISO } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MobileModeTabs, type MobileMode } from "./mode-tabs";
import { MobileTradeCard } from "./trade-card";
import { RValue } from "@/components/trades/result";
import type { Trade } from "@/types/database";

export function MobileDayFeed({
  date,
  trades,
  initialMode,
}: {
  date: string;
  trades: Trade[];
  initialMode: MobileMode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const visible = useMemo(
    () =>
      mode === "all"
        ? trades
        : trades.filter((trade) => trade.journal_mode === mode),
    [mode, trades],
  );
  const totalR = visible.reduce(
    (sum, trade) => sum + Number(trade.realized_r ?? 0),
    0,
  );

  function changeMode(nextMode: MobileMode) {
    setMode(nextMode);
    const url = new URL(window.location.href);
    if (nextMode === "live") url.searchParams.delete("mode");
    else url.searchParams.set("mode", nextMode);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="-mx-3 sm:mx-auto sm:max-w-2xl">
      <header className="px-3 pb-4">
        <div className="mb-4 flex items-center gap-3">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => router.back()}
            className="control-square shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="section-kicker text-primary">Daily feed</p>
            <h1 className="truncate text-lg font-semibold">
              {format(parseISO(date), "EEEE d MMMM yyyy")}
            </h1>
          </div>
          <div className="text-right">
            <RValue value={totalR} className="text-xl font-semibold" />
            <p className="text-[10px] text-muted">
              {visible.length} trade{visible.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <MobileModeTabs value={mode} onChange={changeMode} />
      </header>
      {visible.length ? (
        <div className="grid gap-4">
          {visible.map((trade) => (
            <MobileTradeCard
              key={trade.id}
              trade={trade}
              href={`/trades/${trade.id}`}
              footerLabel="Open trade details"
            />
          ))}
        </div>
      ) : (
        <div className="mx-3 grid min-h-48 place-items-center rounded-xl border border-dashed border-border text-sm text-muted">
          No {mode === "all" ? "" : `${mode} `}trades for this day
        </div>
      )}
    </div>
  );
}
