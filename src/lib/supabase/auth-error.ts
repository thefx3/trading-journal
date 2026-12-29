import { isAuthRetryableFetchError } from "@supabase/supabase-js";

/**
 * Supabase did not answer, failed or refused for now: this says nothing about
 * the session, and the user must not be treated as signed out.
 */
export function isAuthUnavailable(
  error: { status?: number } | null | undefined,
) {
  const status = error?.status ?? 0;
  return isAuthRetryableFetchError(error) || status === 429 || status >= 500;
}
