"use client";

import { useActionState, useEffect, useState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/message";
import { clearOfflineCopies } from "@/lib/offline/copies";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(
    signIn,
    undefined,
  );
  const [signupState, signupAction, signupPending] = useActionState(
    signUp,
    undefined,
  );
  // Signed out: the next person on this device must not read them.
  useEffect(() => void clearOfflineCopies().catch(() => {}), []);
  const state = mode === "login" ? loginState : signupState;
  const pending = loginPending || signupPending;
  return (
    <div className="w-full max-w-[340px]">
      <p className="font-semibold tracking-[-0.02em]">Risknote</p>
      <h1 className="mb-8 mt-6 text-[28px] font-semibold leading-tight tracking-[-0.03em]">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>
      <form
        action={mode === "login" ? loginAction : signupAction}
        className="grid gap-5"
      >
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" hint="8+ characters">
          <Input
            name="password"
            type="password"
            minLength={8}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
          />
        </Field>
        {state?.error ? (
          <FormMessage tone="error">{state.error}</FormMessage>
        ) : null}
        {state?.message ? (
          <FormMessage tone="success">{state.message}</FormMessage>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          disabled={pending}
          className="mt-2"
        >
          {pending
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </Button>
      </form>
      <Button
        type="button"
        variant="quiet"
        className="mt-3"
        onClick={() => setMode(mode === "login" ? "signup" : "login")}
      >
        {mode === "login"
          ? "New here? Create an account"
          : "Already have an account? Sign in"}
      </Button>
    </div>
  );
}
