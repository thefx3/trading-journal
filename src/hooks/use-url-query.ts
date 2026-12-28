"use client";

import { usePathname, useSearchParams } from "next/navigation";

/**
 * View state kept in the URL without a server round trip. Next.js keeps
 * `useSearchParams` in sync with the History API, including back and forward.
 */
export function useUrlQuery() {
  const pathname = usePathname();
  const params = useSearchParams();

  /** Sets the given keys; an empty value removes the key. */
  function update(
    changes: Record<string, string | undefined>,
    history: "push" | "replace" = "replace",
  ) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes))
      if (value) next.set(key, value);
      else next.delete(key);
    const url = next.size ? `${pathname}?${next}` : pathname;
    if (history === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }

  return { params, update };
}
