import type { TradingSession } from "@/types/database";

const NEW_YORK_TIME = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function minutesInNewYork(date: Date) {
  const parts = NEW_YORK_TIME.formatToParts(date);
  const value = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return Number(value.hour) * 60 + Number(value.minute);
}

export function getTradingSession(
  instrument: string,
  datetime: Date,
): TradingSession {
  void instrument;
  const minutes = minutesInNewYork(datetime);
  if (minutes >= 480 && minutes < 720) return "new_york_am";
  if (minutes >= 720 && minutes < 810) return "new_york_lunch";
  if (minutes >= 810 && minutes < 1020) return "new_york_pm";
  if (minutes >= 180 && minutes < 720) return "london";
  if (minutes >= 1080 || minutes < 180) return "asia";
  return "other";
}
