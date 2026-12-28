"use client";

import { useActionState, useState } from "react";
import {
  saveTimePreferences,
  type PreferenceState,
  type TimePreferenceValues,
} from "@/app/actions/preferences";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/message";
import { TextSelect } from "@/components/ui/text-select";

const TIMEZONES = [
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "Europe/London",
  "Asia/Tokyo",
  "UTC",
];
const INITIAL_STATE: PreferenceState = { status: "idle" };

export function ClockPreferencesForm({
  initial,
}: {
  initial: TimePreferenceValues;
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
    <form action={action}>
      <Row label="Timezone" divided>
        <TextSelect
          aria-label="Timezone"
          name="timezone"
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
        >
          {TIMEZONES.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </TextSelect>
      </Row>
      <Row label="Time format" divided>
        <TextSelect
          aria-label="Time format"
          name="timeFormat"
          value={timeFormat}
          onChange={(event) =>
            setTimeFormat(event.target.value as "12h" | "24h")
          }
        >
          <option value="24h">24-hour</option>
          <option value="12h">12-hour</option>
        </TextSelect>
      </Row>
      <Row label={<label htmlFor="show-seconds">Show seconds</label>} divided>
        <input
          id="show-seconds"
          type="checkbox"
          name="showSeconds"
          checked={showSeconds}
          onChange={(event) => setShowSeconds(event.target.checked)}
          className="size-[18px] accent-primary-solid"
        />
      </Row>
      <div className="mt-2 flex flex-wrap items-center gap-x-6">
        <Button disabled={!dirty || pending} className="text-primary">
          {pending ? "Saving…" : "Save clock"}
        </Button>
        {state.status === "error" ? (
          <FormMessage tone="error">{state.message}</FormMessage>
        ) : state.status === "success" && !dirty ? (
          <FormMessage tone="success">{state.message}</FormMessage>
        ) : null}
      </div>
    </form>
  );
}
