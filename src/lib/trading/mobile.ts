import type { JournalMode } from "@/types/database";

export type MobileMode = JournalMode | "all";

export function parseMobileMode(value: unknown): MobileMode {
  return value === "study" || value === "practice" || value === "all"
    ? value
    : "live";
}

export function mobileModeHref(pathname: string, mode: MobileMode) {
  return mode === "live" ? pathname : `${pathname}?mode=${mode}`;
}
