"use client";

import { useEffect, useEffectEvent } from "react";

const EVENT = "risknote:latest-trade";

/** Asks the mobile feed, already on screen, to go back to its latest trade. */
export function requestLatestTrade() {
  window.dispatchEvent(new Event(EVENT));
}

export function useLatestTradeRequest(onRequest: () => void) {
  const handle = useEffectEvent(onRequest);
  useEffect(() => {
    const listener = () => handle();
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
  }, []);
}
