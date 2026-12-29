import { cookies } from "next/headers";
import { CalendarExplorer } from "@/components/calendar/calendar-explorer";
import { CALENDAR_RESULTS_COOKIE } from "@/lib/calendar-results";
import {
  getJournalPreferences,
  getTradesWithMainChart,
} from "@/lib/supabase/queries";
import { currentDateInTimezone } from "@/lib/trading/date";

export default async function CalendarPage() {
  const [trades, preferences, cookieStore] = await Promise.all([
    getTradesWithMainChart(),
    getJournalPreferences(),
    cookies(),
  ]);
  return (
    <CalendarExplorer
      trades={trades}
      todayKey={currentDateInTimezone(preferences.timezone)}
      initialResultsOnly={cookieStore.has(CALENDAR_RESULTS_COOKIE)}
    />
  );
}
