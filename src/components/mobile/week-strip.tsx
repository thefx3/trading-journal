import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { outcomeOf } from "@/lib/trading/charts";
import { cn } from "@/lib/utils";

const DOTS = { win: "bg-positive", loss: "bg-negative", be: "bg-muted" };

/** Monday to Sunday around the active date; a dot marks a traded day. */
export function MobileWeekStrip({
  activeDate,
  dailyR,
  onSelect,
}: {
  activeDate: string;
  dailyR: Map<string, number>;
  onSelect: (date: string) => void;
}) {
  const monday = startOfWeek(parseISO(activeDate), { weekStartsOn: 1 });
  return (
    <div
      role="group"
      aria-label="Days of the week"
      className="grid grid-cols-7 gap-1"
    >
      {Array.from({ length: 7 }, (_, index) => {
        const day = addDays(monday, index);
        const date = format(day, "yyyy-MM-dd");
        const active = date === activeDate;
        const realizedR = dailyR.get(date);
        const traded = realizedR !== undefined;
        return (
          <button
            key={index}
            type="button"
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
      })}
    </div>
  );
}
