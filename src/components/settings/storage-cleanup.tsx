"use client";

import { useActionState } from "react";
import {
  cleanupOrphanedCharts,
  type StorageCleanupState,
} from "@/app/actions/storage";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/message";

const INITIAL_STATE: StorageCleanupState = { status: "idle" };

export function StorageCleanup() {
  const [state, action, pending] = useActionState(
    cleanupOrphanedCharts,
    INITIAL_STATE,
  );
  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-x-6">
      <Button disabled={pending}>
        {pending ? "Checking…" : "Clean unused files"}
      </Button>
      {state?.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "neutral"}>
          {state.message}
        </FormMessage>
      ) : null}
    </form>
  );
}
