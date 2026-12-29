"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useOnline } from "@/hooks/use-online";

/** Kept from the first visit, even when they were never opened. */
const MAIN_PAGES = ["/journal", "/profile", "/playbook"];
/** Leaves the network to the page being opened. */
const SAVE_DELAY = 3000;

/** Keeps the pages being read for later, and says when the network is gone. */
export function OfflineSupport() {
  const pathname = usePathname();
  const online = useOnline();

  useEffect(() => {
    // In development, saved files would hide the changes being made.
    if (process.env.NODE_ENV !== "production") return;
    if (!online || !("serviceWorker" in navigator)) return;
    const timer = setTimeout(async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none",
        });
        const { active } = await navigator.serviceWorker.ready;
        active?.postMessage({
          type: "save-pages",
          paths: [...new Set([pathname, ...MAIN_PAGES])],
        });
      } catch {
        // Private browsing can refuse it: the app works without copies.
      }
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [online, pathname]);

  return (
    <p role="status">
      {online ? null : (
        <span className="pointer-events-none fixed bottom-[calc(var(--mobile-nav)+env(safe-area-inset-bottom))] left-1/2 z-50 -translate-x-1/2 translate-y-1/2 whitespace-nowrap rounded-full border border-border bg-background px-3 text-[13px] leading-[22px] text-muted lg:bottom-6">
          Offline, saved copy
        </span>
      )}
    </p>
  );
}
