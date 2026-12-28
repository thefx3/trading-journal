import { CalendarExplorer } from "@/components/calendar/calendar-explorer";
import {
  getJournalPreferences,
  getTradesWithMainChart,
} from "@/lib/supabase/queries";
import { currentDateInTimezone } from "@/lib/trading/date";

export default async function CalendarPage() {
  const [trades, preferences] = await Promise.all([
    getTradesWithMainChart(),
    getJournalPreferences(),
  ]);
  return (
    <CalendarExplorer
      trades={trades}
      todayKey={currentDateInTimezone(preferences.timezone)}
    />
  );
}
