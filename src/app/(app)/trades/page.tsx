import { TradesExplorer } from "@/components/trades/trades-explorer";
import { getTrades } from "@/lib/supabase/queries";

export default async function TradesPage() {
  return <TradesExplorer trades={await getTrades()} />;
}
