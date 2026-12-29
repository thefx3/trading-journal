import { JournalView } from "@/components/journal/journal-view";
import { MobileHomeFeed } from "@/components/mobile/home-feed";
import {
  getJournalPreferences,
  getTradesByIds,
  getTradeSummaries,
} from "@/lib/supabase/queries";
import { currentDateInTimezone } from "@/lib/trading/date";
import { calculateMonthlyR } from "@/lib/trading/metrics";
import {
  filterByMode,
  MOBILE_MODE,
  parseModeFilter,
} from "@/lib/trading/mode-filter";

/** Trades sent with their charts; each feed loads the others on the way. */
const FIRST_TRADES = 5;

/** `date` is the day the desktop feed opens on, the latest one by default. */
export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; mode?: string }>;
}) {
  const [{ date, mode }, allTrades, preferences] = await Promise.all([
    searchParams,
    getTradeSummaries(),
    getJournalPreferences(),
  ]);
  const todayKey = currentDateInTimezone(preferences.timezone);
  // Each feed opens on its own trades: the mobile one starts with one mode.
  const firstIds = new Set(
    [
      allTrades.filter((trade) => !date || trade.trade_date <= date),
      filterByMode(allTrades, parseModeFilter(mode, MOBILE_MODE)),
    ].flatMap((trades) => trades.slice(0, FIRST_TRADES).map(({ id }) => id)),
  );
  const firstTrades = await getTradesByIds([...firstIds]);

  return (
    <>
      <div className="lg:hidden">
        <MobileHomeFeed
          trades={allTrades}
          initialLoaded={firstTrades}
          monthlyR={calculateMonthlyR(allTrades)}
          todayKey={todayKey}
        />
      </div>
      <div className="hidden lg:block">
        <JournalView
          trades={allTrades}
          initialLoaded={firstTrades}
          todayKey={todayKey}
        />
      </div>
    </>
  );
}
