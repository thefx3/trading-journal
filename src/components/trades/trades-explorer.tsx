"use client";

import { Page } from "@/components/layout/page";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import { TradeCardView } from "@/components/trades/trade-card-view";
import { TradeDateFilter } from "@/components/trades/trade-date-filter";
import {
  readTradeFilters,
  TradeFilterControls,
} from "@/components/trades/trade-filter-controls";
import { TradeList } from "@/components/trades/trade-list";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { EmptyState } from "@/components/ui/message";
import { useModeFilter } from "@/hooks/use-mode-filter";
import { useUrlQuery } from "@/hooks/use-url-query";
import { filterTrades } from "@/lib/trading/filters";
import { countLabel } from "@/lib/trading/format";
import { DESKTOP_MODE } from "@/lib/trading/mode-filter";
import type { Trade } from "@/types/database";

const VIEWS = [
  { value: "cards", label: "Cards" },
  { value: "list", label: "List" },
] as const;

export function TradesExplorer({ trades }: { trades: Trade[] }) {
  const { params, update } = useUrlQuery();
  const [mode] = useModeFilter(DESKTOP_MODE);
  const view = params.get("view") === "list" ? "list" : "cards";
  const filters = readTradeFilters(params);
  const visible = filterTrades(trades, { ...filters, mode });
  const instruments = [
    ...new Set(trades.map((trade) => trade.instrument.symbol)),
  ].sort();
  const change = (changes: Record<string, string | undefined>) =>
    update(changes, "push");
  return (
    <Page
      title="Trades"
      meta={countLabel(visible.length, "entry", "entries")}
      actions={
        <div className="lg:hidden">
          <ModeFilterSelect fallback={DESKTOP_MODE} />
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-6 lg:-mt-2">
        <TradeFilterControls
          filters={filters}
          instruments={instruments}
          onChange={change}
          className="gap-x-6 *:shrink-0 max-lg:-mx-5 max-lg:w-screen max-lg:overflow-x-auto max-lg:px-5 max-lg:[scrollbar-width:none] lg:flex-wrap"
        >
          <TradeDateFilter filters={filters} onChange={change} />
        </TradeFilterControls>
        <ChoiceGroup
          label="Trade view"
          options={VIEWS}
          value={view}
          onChange={(next) =>
            update({ view: next === "list" ? next : undefined })
          }
        />
      </div>
      {!visible.length ? (
        <EmptyState>
          {trades.length
            ? "No trade matches these filters"
            : "Add your first trade to start your journal"}
        </EmptyState>
      ) : view === "cards" ? (
        <TradeCardView trades={visible} />
      ) : (
        <TradeList trades={visible} />
      )}
    </Page>
  );
}
