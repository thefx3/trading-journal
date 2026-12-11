import {
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";

export type ProfileMonth = { key: string; days: string[] };

export function buildProfileMonths(
  tradedDates: Iterable<string>,
  todayKey: string,
  compact: boolean,
): ProfileMonth[] {
  const dates = [...new Set(tradedDates)].filter((date) => date <= todayKey);
  if (compact) {
    const daysByMonth = new Map<string, string[]>();
    for (const date of dates.toSorted().reverse()) {
      const key = date.slice(0, 7);
      const month = daysByMonth.get(key);
      if (month) month.push(date);
      else daysByMonth.set(key, [date]);
    }
    return [...daysByMonth].map(([key, days]) => ({ key, days }));
  }

  const months: ProfileMonth[] = [];
  const earliest = dates.reduce(
    (current, date) => (date < current ? date : current),
    todayKey,
  );
  let cursor = startOfMonth(parseISO(todayKey));
  const earliestMonth = format(startOfMonth(parseISO(earliest)), "yyyy-MM-dd");
  while (format(cursor, "yyyy-MM-dd") >= earliestMonth) {
    const monthEnd = endOfMonth(cursor);
    const end =
      format(monthEnd, "yyyy-MM-dd") > todayKey ? parseISO(todayKey) : monthEnd;
    months.push({
      key: format(cursor, "yyyy-MM"),
      days: eachDayOfInterval({ start: cursor, end })
        .reverse()
        .map((day) => format(day, "yyyy-MM-dd")),
    });
    cursor = subMonths(cursor, 1);
  }
  return months;
}
