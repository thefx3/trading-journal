"use client";

import { format, parseISO } from "date-fns";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import { BACK_LINK, PageHeader } from "@/components/layout/page";
import { MobileTradePost } from "@/components/mobile/trade-post";
import { RValue } from "@/components/trades/result";
import { EmptyState } from "@/components/ui/message";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { countLabel } from "@/lib/trading/format";
import {
  filterByMode,
  MOBILE_MODE,
  noTradeLabel,
} from "@/lib/trading/mode-filter";
import type { Trade } from "@/types/database";

export function MobileDayFeed({
  date,
  trades,
}: {
  date: string;
  trades: Trade[];
}) {
  const router = useRouter();
  const [mode] = useModeFilter(MOBILE_MODE);
  const visible = filterByMode(trades, mode);
  const totalR = visible.reduce(
    (sum, trade) => sum + Number(trade.realized_r ?? 0),
    0,
  );
  return (
    <>
      <div className="border-b border-border px-5 pb-3 pt-4">
        <button
          type="button"
          onClick={() => router.back()}
          className={BACK_LINK}
        >
          <ChevronLeft aria-hidden className="size-4" />
          Back
        </button>
        <PageHeader
          title={format(parseISO(date), "EEE d MMM yyyy")}
          actions={<RValue value={totalR} className="text-[17px]" />}
        />
        <div className="flex items-center justify-between text-muted">
          <ModeFilterSelect fallback={MOBILE_MODE} />
          {countLabel(visible.length, "trade")}
        </div>
      </div>
      {visible.length ? (
        <div className="divide-y divide-border">
          {visible.map((trade, index) => (
            <div key={trade.id} className="h-[min(560px,75dvh)]">
              <MobileTradePost
                trade={trade}
                href={`/trades/${trade.id}`}
                priority={index === 0}
              />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState>{noTradeLabel(mode)} on this day</EmptyState>
      )}
    </>
  );
}
