import type { SupabaseClient } from "@supabase/supabase-js";
import { isAuthUnavailable } from "./auth-error";

/**
 * Who is signed in, for reads. The signature of the session is checked here,
 * without a call to Supabase when the project signs with an asymmetric key. A
 * session revoked elsewhere is accepted until its token expires, as the
 * database does. Mutations ask Supabase with `getUser`.
 */
export async function readSession({ auth }: Pick<SupabaseClient, "auth">) {
  const { data, error } = await auth.getClaims();
  if (data)
    return {
      user: { id: data.claims.sub, email: data.claims.email },
      error: null,
    };
  if (!error || isAuthUnavailable(error)) return { user: null, error };
  // Supabase has the last word, as on the sign-in page: if the two disagreed,
  // they would redirect to each other forever.
  const answer = await auth.getUser();
  const { user } = answer.data;
  return {
    user: user && { id: user.id, email: user.email },
    error: answer.error,
  };
}
