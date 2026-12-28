import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { JournalView } from "@/components/journal/journal-view";
import { MobileHomeFeed } from "@/components/mobile/home-feed";
import {
  getJournalPreferences,
  getTradesByIds,
  getTradeSummaries,
} from "@/lib/supabase/queries";
import { currentDateInTimezone } from "@/lib/trading/date";
import { calculateMonthlyR } from "@/lib/trading/metrics";

/** Trades sent with their charts; the feed loads the others on the way. */
const FIRST_TRADES = 5;

/** `date` is the day the desktop feed opens on, the latest one by default. */
export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ date }, allTrades, preferences] = await Promise.all([
    searchParams,
    getTradeSummaries(),
    getJournalPreferences(),
  ]);
  const todayKey = currentDateInTimezone(preferences.timezone);
  const monday = startOfWeek(parseISO(todayKey), { weekStartsOn: 1 });
  const mobileOldestWeekStart = format(addDays(monday, -7), "yyyy-MM-dd");
  const isInMobileFeed = (tradeDate: string) =>
    tradeDate >= mobileOldestWeekStart;

  const firstIds = new Set(
    allTrades
      .filter((trade) => !date || trade.trade_date <= date)
      .slice(0, FIRST_TRADES)
      .map(({ id }) => id),
  );
  const trades = await getTradesByIds(
    allTrades
      .filter(
        ({ id, trade_date }) => firstIds.has(id) || isInMobileFeed(trade_date),
      )
      .map(({ id }) => id),
  );

  return (
    <>
      <div className="lg:hidden">
        <MobileHomeFeed
          initialTrades={trades.filter((trade) =>
            isInMobileFeed(trade.trade_date),
          )}
          initialOldestWeekStart={mobileOldestWeekStart}
          initialHasMore={allTrades.some(
            (trade) => trade.trade_date < mobileOldestWeekStart,
          )}
          monthlyR={calculateMonthlyR(allTrades)}
          todayKey={todayKey}
        />
      </div>
      <div className="hidden lg:block">
        <JournalView
          trades={allTrades}
          initialLoaded={trades}
          todayKey={todayKey}
        />
      </div>
    </>
  );
}
