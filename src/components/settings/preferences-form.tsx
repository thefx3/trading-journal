"use client";
import { useActionState, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import {
  saveTimePreferences,
  type PreferenceState,
  type TimePreferenceValues,
} from "@/app/actions/preferences";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import type { ColorPalette, Theme } from "@/lib/appearance";
import { cn } from "@/lib/utils";

const TIMEZONES = [
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "Europe/London",
  "Asia/Tokyo",
  "UTC",
];
const INITIAL_STATE: PreferenceState = { status: "idle" };

export function PreferencesForm({
  initial,
  embedded = false,
}: {
  initial: TimePreferenceValues;
  embedded?: boolean;
}) {
  const [state, action, pending] = useActionState(
    saveTimePreferences,
    INITIAL_STATE,
  );
  const baseline = state.values ?? initial;
  const [timezone, setTimezone] = useState(initial.timezone);
  const [timeFormat, setTimeFormat] = useState(initial.timeFormat);
  const [showSeconds, setShowSeconds] = useState(initial.showSeconds);
  const dirty =
    timezone !== baseline.timezone ||
    timeFormat !== baseline.timeFormat ||
    showSeconds !== baseline.showSeconds;
  return (
    <form action={action} className={embedded ? "" : "surface rounded-lg p-5"}>
      <h2 className="font-medium">Market clock</h2>
      <p className="mb-5 mt-1 text-sm text-muted">
        Controls the clock displayed beside Add a trade.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Timezone">
          <Select
            name="timezone"
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
          >
            {TIMEZONES.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
        </Field>
        <Field label="Time format">
          <Select
            name="timeFormat"
            value={timeFormat}
            onChange={(event) =>
              setTimeFormat(event.target.value as "12h" | "24h")
            }
          >
            <option value="24h">24-hour</option>
            <option value="12h">12-hour</option>
          </Select>
        </Field>
        <label className="flex items-center gap-2 text-sm text-muted sm:col-span-2">
          <input
            type="checkbox"
            name="showSeconds"
            checked={showSeconds}
            onChange={(event) => setShowSeconds(event.target.checked)}
            className="accent-primary"
          />
          Show seconds
        </label>
        <Button disabled={!dirty || pending} className="mt-2 sm:col-span-2">
          {pending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : state.status === "success" && !dirty ? (
            <>
              <Check className="h-4 w-4" />
              Saved
            </>
          ) : (
            "Save preferences"
          )}
        </Button>
        {state.status === "error" ? (
          <p className="text-sm text-red-500 sm:col-span-2">{state.message}</p>
        ) : null}
      </div>
    </form>
  );
}

export function ThemePreferences({ embedded = false }: { embedded?: boolean }) {
  const { theme, palette, setTheme, setPalette, pending } = useTheme();
  const themeChoices: { value: Theme; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "System" },
  ];
  const paletteChoices: {
    value: ColorPalette;
    label: string;
    swatch: string;
  }[] = [
    { value: "blue", label: "Blue", swatch: "bg-[#1769e0]" },
    { value: "sage", label: "Sage", swatch: "bg-[#39745f]" },
    { value: "amber", label: "Amber", swatch: "bg-[#a56220]" },
  ];
  return (
    <section
      className={
        embedded ? "mt-5 border-t border-border pt-5" : "surface rounded-lg p-5"
      }
    >
      <h2 className="font-medium">Appearance</h2>
      <p className="mb-4 mt-1 text-sm text-muted">
        Choose the contrast and accent used throughout Risknote.
      </p>
      <div
        role="group"
        className="grid grid-cols-3 gap-2"
        aria-label="Color mode"
      >
        {themeChoices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            disabled={pending}
            aria-pressed={theme === choice.value}
            onClick={() => setTheme(choice.value)}
            className={cn(
              "control disabled:opacity-50",
              theme === choice.value &&
                "border-primary bg-primary/10 font-medium text-primary",
            )}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <div className="mt-5 border-t border-border pt-5">
        <h3 className="text-sm font-medium">Accent palette</h3>
        <div
          role="group"
          className="mt-3 grid gap-2 sm:grid-cols-3"
          aria-label="Accent palette"
        >
          {paletteChoices.map((choice) => (
            <button
              key={choice.value}
              type="button"
              disabled={pending}
              aria-pressed={palette === choice.value}
              onClick={() => setPalette(choice.value)}
              className={cn(
                "flex h-11 items-center gap-2.5 rounded-md border border-border bg-control px-3 text-left text-sm text-muted transition hover:border-primary/30 hover:text-foreground disabled:opacity-50",
                palette === choice.value &&
                  "border-primary bg-primary/[0.07] font-medium text-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn("h-3 w-3 rounded-full", choice.swatch)}
              />
              {choice.label}
              {palette === choice.value ? (
                <Check className="ml-auto h-4 w-4 text-primary" />
              ) : null}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
