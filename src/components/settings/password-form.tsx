"use client";

import { useActionState } from "react";
import { updatePassword } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/message";

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  return (
    <form
      action={action}
      className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2"
      aria-label="Password"
    >
      <Field label="New password" hint="8+ characters">
        <Input
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
        />
      </Field>
      <Field label="Confirm password">
        <Input
          name="confirmation"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
        />
      </Field>
      <div className="flex flex-wrap items-center gap-x-6 sm:col-span-2">
        <Button disabled={pending} className="text-primary">
          {pending ? "Updating…" : "Update password"}
        </Button>
        {state?.error ? (
          <FormMessage tone="error">{state.error}</FormMessage>
        ) : state?.message ? (
          <FormMessage tone="success">{state.message}</FormMessage>
        ) : null}
      </div>
    </form>
  );
}
