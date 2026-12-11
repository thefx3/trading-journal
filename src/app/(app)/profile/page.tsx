import { MobileProfileGrid } from "@/components/mobile/profile-grid";
import {
  getCurrentUser,
  getJournalPreferences,
  getMobileProfileTrades,
} from "@/lib/supabase/queries";
import { currentDateInTimezone } from "@/lib/trading/date";
import { parseMobileMode } from "@/lib/trading/mobile";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const [params, trades, preferences, user] = await Promise.all([
    searchParams,
    getMobileProfileTrades(),
    getJournalPreferences(),
    getCurrentUser(),
  ]);
  return (
    <MobileProfileGrid
      trades={trades}
      todayKey={currentDateInTimezone(preferences.timezone)}
      initialMode={parseMobileMode(params.mode)}
      email={user?.email}
      compact={preferences.compactProfile}
    />
  );
}
