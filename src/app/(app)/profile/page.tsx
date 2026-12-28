import { MobileProfileGrid } from "@/components/mobile/profile-grid";
import {
  getJournalPreferences,
  getTradesWithMainChart,
} from "@/lib/supabase/queries";
import { currentDateInTimezone } from "@/lib/trading/date";

export default async function ProfilePage() {
  const [trades, preferences] = await Promise.all([
    getTradesWithMainChart(),
    getJournalPreferences(),
  ]);
  return (
    <MobileProfileGrid
      trades={trades}
      todayKey={currentDateInTimezone(preferences.timezone)}
      hideEmptyDays={preferences.compactProfile}
    />
  );
}
