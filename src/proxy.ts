import { isAuthUnavailable } from "@/lib/supabase/auth-error";
import { readSession } from "@/lib/supabase/session";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/journal", "/trades", "/playbook", "/profile", "/settings"];

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  const { pathname } = request.nextUrl;
  // The sign-in page asks Supabase, to let a session revoked elsewhere sign in
  // again.
  const { user, error } = pathname.startsWith("/login")
    ? await supabase.auth
        .getUser()
        .then(({ data, error }) => ({ user: data.user, error }))
    : await readSession(supabase);
  // Supabase is down: the session may be valid. Signing in would not help, and
  // the sign-in page deletes the offline copies. The layout shows the error.
  if (isAuthUnavailable(error)) return response;

  /** Keeps the session that was just refreshed or removed. */
  const redirect = (path: string) => {
    const target = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
    return target;
  };
  if (!user && PROTECTED.some((path) => pathname.startsWith(path)))
    return redirect("/login");
  if (user && pathname.startsWith("/login")) return redirect("/journal");
  return response;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
