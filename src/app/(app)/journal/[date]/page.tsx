import { format, isValid, parseISO } from "date-fns";
import { notFound } from "next/navigation";
import {
  COMPARISON_MODES,
  ModeComparisonColumn,
} from "@/components/journal/mode-comparison";
import { Page } from "@/components/layout/page";
import { MobileDayFeed } from "@/components/mobile/day-feed";
import { getTradesInDateRange } from "@/lib/supabase/queries";
import type { JournalMode } from "@/types/database";

function comparisonMode(
  value: string | undefined,
  fallback: JournalMode,
): JournalMode {
  return COMPARISON_MODES.find((mode) => mode === value) ?? fallback;
}

export default async function DayPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ left?: string; right?: string }>;
}) {
  const [{ date }, query] = await Promise.all([params, searchParams]);
  const parsedDate = parseISO(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValid(parsedDate)) notFound();
  const left = comparisonMode(query.left, "live");
  const requestedRight = comparisonMode(query.right, "study");
  const right =
    requestedRight === left
      ? COMPARISON_MODES.find((mode) => mode !== left)!
      : requestedRight;
  const trades = await getTradesInDateRange(date, date);
  return (
    <>
      <div className="lg:hidden">
        <MobileDayFeed date={date} trades={trades} />
      </div>
      <div className="hidden lg:block">
        <Page
          title={format(parsedDate, "EEEE d MMMM yyyy")}
          back={{
            href: `/journal/calendar?month=${date.slice(0, 7)}`,
            label: "Calendar",
          }}
        >
          <div className="grid grid-cols-2 items-start gap-14">
            <ModeComparisonColumn
              side="left"
              mode={left}
              otherMode={right}
              date={date}
              trades={trades}
            />
            <ModeComparisonColumn
              side="right"
              mode={right}
              otherMode={left}
              date={date}
              trades={trades}
            />
          </div>
        </Page>
      </div>
    </>
  );
}
