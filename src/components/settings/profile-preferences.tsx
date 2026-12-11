"use client";

import { useState, useTransition } from "react";
import { updateCompactProfile } from "@/app/actions/preferences";
import { cn } from "@/lib/utils";

export function ProfilePreferences({
  initialCompact,
}: {
  initialCompact: boolean;
}) {
  const [compact, setCompact] = useState(initialCompact);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !compact;
    setCompact(next);
    startTransition(async () => {
      const result = await updateCompactProfile(next);
      if (!result.ok) setCompact(!next);
    });
  }

  return (
    <section className="mt-5 border-t border-border pt-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">Compact profile</h3>
          <p className="mt-1 text-xs leading-5 text-muted">
            Show only traded days in the profile grid.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={compact}
          aria-label="Compact profile"
          disabled={pending}
          onClick={toggle}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full border transition disabled:opacity-55",
            compact ? "border-primary bg-primary" : "border-border bg-control",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-4 w-4 rounded-full transition-transform",
              compact
                ? "translate-x-5 bg-on-primary"
                : "translate-x-0.5 bg-muted",
            )}
          />
        </button>
      </div>
    </section>
  );
}
