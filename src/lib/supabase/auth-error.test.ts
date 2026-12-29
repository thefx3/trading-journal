import {
  AuthApiError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
} from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { isAuthUnavailable } from "./auth-error";

describe("isAuthUnavailable", () => {
  it("recognises an outage", () => {
    for (const error of [
      new AuthRetryableFetchError("fetch failed", 0),
      new AuthRetryableFetchError("", 503),
      new AuthApiError("Internal error", 500, undefined),
      new AuthApiError("Too many requests", 429, undefined),
    ])
      expect(isAuthUnavailable(error)).toBe(true);
  });

  it("lets a real sign-out through", () => {
    for (const error of [
      null,
      new AuthSessionMissingError(),
      new AuthApiError("Session not found", 403, "session_not_found"),
    ])
      expect(isAuthUnavailable(error)).toBe(false);
  });
});
