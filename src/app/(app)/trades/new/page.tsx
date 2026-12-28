import { Page } from "@/components/layout/page";
import { TradeForm } from "@/components/trades/trade-form";
import {
  getImageContexts,
  getInstruments,
  getJournalPreferences,
} from "@/lib/supabase/queries";

export default async function NewTradePage() {
  const [instruments, preferences, imageContexts] = await Promise.all([
    getInstruments(),
    getJournalPreferences(),
    getImageContexts(),
  ]);
  return (
    <Page title="Add a trade">
      <TradeForm
        instruments={instruments}
        imageContexts={imageContexts}
        timezone={preferences.timezone}
      />
    </Page>
  );
}
