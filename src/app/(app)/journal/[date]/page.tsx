import { format, isValid, parseISO } from "date-fns";
import { notFound } from "next/navigation";
import {
  ModeComparisonColumn,
  type ComparisonMode,
} from "@/components/journal/mode-comparison";
import { PageHeader } from "@/components/layout/page-header";
import { MobileDayFeed } from "@/components/mobile/day-feed";
import {
  getJournalPreferences,
  getTradesInDateRange,
} from "@/lib/supabase/queries";
import { parseMobileMode } from "@/lib/trading/mobile";

const MODES: ComparisonMode[] = ["live", "study", "practice"];

function isComparisonMode(value: string | undefined): value is ComparisonMode {
  return MODES.some((mode) => mode === value);
}

function comparisonMode(
  value: string | undefined,
  fallback: ComparisonMode,
): ComparisonMode {
  return isComparisonMode(value) ? value : fallback;
}

export default async function DayPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ left?: string; right?: string; mode?: string }>;
}) {
  const [{ date }, query] = await Promise.all([params, searchParams]);
  const parsedDate = parseISO(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValid(parsedDate)) notFound();
  const left = comparisonMode(query.left, "live");
  const requestedRight = comparisonMode(query.right, "study");
  const right =
    requestedRight === left
      ? MODES.find((mode) => mode !== left)!
      : requestedRight;
  const [allTrades, preferences] = await Promise.all([
    getTradesInDateRange(date, date),
    getJournalPreferences(),
  ]);
  const trades = allTrades;
  return (
    <>
      <div className="lg:hidden">
        <MobileDayFeed
          date={date}
          trades={trades}
          initialMode={parseMobileMode(query.mode)}
        />
      </div>
      <div className="hidden lg:block">
        <PageHeader
          title={format(parsedDate, "d MMMM yyyy")}
          description="Compare your execution with your reconstructed market read."
        />
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <ModeComparisonColumn
            side="left"
            mode={left}
            otherMode={right}
            date={date}
            trades={trades}
            timezone={preferences.timezone}
          />
          <ModeComparisonColumn
            side="right"
            mode={right}
            otherMode={left}
            date={date}
            trades={trades}
            timezone={preferences.timezone}
          />
        </div>
      </div>
    </>
  );
}
