"use client";

import { useState, useTransition } from "react";
import { updateCompactProfile } from "@/app/actions/preferences";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Row } from "@/components/ui/field";

const CHOICES = [
  { value: "hide", label: "Hide" },
  { value: "show", label: "Show" },
] as const;

/** Hiding the empty days is the "compact profile" of the database. */
export function ProfilePreferences({
  initialCompact,
}: {
  initialCompact: boolean;
}) {
  const [compact, setCompact] = useState(initialCompact);
  const [pending, startTransition] = useTransition();

  function change(next: boolean) {
    if (next === compact) return;
    setCompact(next);
    startTransition(async () => {
      const result = await updateCompactProfile(next);
      if (!result.ok) setCompact(!next);
    });
  }

  return (
    <Row label="Empty days on profile" divided>
      <ChoiceGroup
        label="Empty days on profile"
        options={CHOICES}
        value={compact ? "hide" : "show"}
        disabled={pending}
        onChange={(value) => change(value === "hide")}
      />
    </Row>
  );
}
