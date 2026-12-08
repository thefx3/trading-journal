import { MobileProfileGrid } from "@/components/mobile/profile-grid";
import type { MobileMode } from "@/components/mobile/mode-tabs";
import {
  getJournalPreferences,
  getMobileProfileTrades,
} from "@/lib/supabase/queries";

function currentDateIn(timezone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const [params, trades, preferences] = await Promise.all([
    searchParams,
    getMobileProfileTrades(),
    getJournalPreferences(),
  ]);
  const initialMode = (
    params.mode === "study" ||
    params.mode === "practice" ||
    params.mode === "all"
      ? params.mode
      : "live"
  ) as MobileMode;
  return (
    <MobileProfileGrid
      trades={trades}
      todayKey={currentDateIn(preferences.timezone)}
      initialMode={initialMode}
    />
  );
}
