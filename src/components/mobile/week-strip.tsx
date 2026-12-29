import { addDays, format, parseISO } from "date-fns";
import type { useSnapScroll } from "@/hooks/use-snap-scroll";
import { outcomeOf } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";

const DOTS = { win: "bg-positive", loss: "bg-negative", be: "bg-muted" };
/** Weeks drawn on each side of the active one: more than one swipe crosses. */
const WEEKS_AROUND = 6;

/**
 * One week per page, Monday to Sunday, the latest on the right: swipe to go
 * back in time. A dot marks a traded day.
 */
export function MobileWeekStrip({
  weeks,
  activeWeek,
  activeDate,
  dailyR,
  scroll: { ref, handlers },
  onSelect,
}: {
  /** The Monday of each week, latest first. */
  weeks: string[];
  activeWeek: number;
  activeDate: string;
  dailyR: Map<string, number>;
  scroll: Pick<ReturnType<typeof useSnapScroll>, "ref" | "handlers">;
  onSelect: (date: string) => void;
}) {
  return (
    // Right to left, so that the browser opens it on the latest week by itself.
    <div
      ref={ref}
      {...handlers}
      dir="rtl"
      role="group"
      aria-label="Days of the week, swipe for older weeks"
      className="-mx-5 flex h-[60px] snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]"
    >
      {weeks.map((monday, index) => (
        <div
          key={monday}
          dir="ltr"
          aria-hidden={index !== activeWeek}
          className="grid w-full shrink-0 snap-start grid-cols-7 gap-1 px-4"
        >
          {Math.abs(index - activeWeek) <= WEEKS_AROUND ? (
            <WeekDays
              monday={monday}
              activeDate={activeDate}
              reachable={index === activeWeek}
              dailyR={dailyR}
              onSelect={onSelect}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function WeekDays({
  monday,
  activeDate,
  reachable,
  dailyR,
  onSelect,
}: {
  monday: string;
  activeDate: string;
  /** Off-screen weeks stay out of the keyboard order. */
  reachable: boolean;
  dailyR: Map<string, number>;
  onSelect: (date: string) => void;
}) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(parseISO(monday), index);
    const date = format(day, "yyyy-MM-dd");
    const active = date === activeDate;
    const realizedR = dailyR.get(date);
    const traded = realizedR !== undefined;
    return (
      <button
        key={date}
        type="button"
        tabIndex={reachable ? undefined : -1}
        aria-label={`${format(day, "EEEE d MMMM")}${traded ? "" : ", no trades"}`}
        aria-current={active ? "date" : undefined}
        disabled={!traded}
        onClick={() => onSelect(date)}
        className={cn(
          "flex h-[60px] flex-col items-center justify-center rounded-xl text-[13px] leading-snug",
          active
            ? "bg-primary-solid text-on-primary"
            : traded
              ? "text-foreground"
              : "text-muted",
        )}
      >
        {format(day, "EEE")}
        <span className="text-base font-medium leading-snug">
          {format(day, "d")}
        </span>
        <span
          aria-hidden
          className={cn(
            "mt-0.5 size-1 rounded-full",
            traded && !active && DOTS[outcomeOf(realizedR)],
          )}
        />
      </button>
    );
  });
}
