import { PageHeader } from "@/components/layout/page-header";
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
    <>
      <PageHeader
        title="Add a trade"
        description="Capture the charts, then record the occurrence."
        showAddTrade={false}
        preferences={preferences}
      />
      <TradeForm
        instruments={instruments}
        imageContexts={imageContexts}
        timezone={preferences.timezone}
      />
    </>
  );
}
