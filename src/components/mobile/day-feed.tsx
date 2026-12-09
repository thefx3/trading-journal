"use client";

import { format, parseISO } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { MobileModeTabs } from "./mode-tabs";
import { MobileTradeCard } from "./trade-card";
import { useMobileMode } from "./use-mobile-mode";
import { RValue } from "@/components/trades/result";
import type { MobileMode } from "@/lib/trading/mobile";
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
  const [mode, changeMode] = useMobileMode(initialMode);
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

  return (
    <div className="-mx-3 overflow-x-clip sm:-mx-5 lg:mx-auto lg:max-w-2xl">
      <header className="border-b border-border/70 px-4 pb-4 pt-1">
        <div className="mb-5 flex items-center gap-3">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => router.back()}
            className="control-square shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
              Daily journal
            </p>
            <h1 className="mt-0.5 truncate text-base font-semibold">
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
        <div className="grid gap-5 pt-4">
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
