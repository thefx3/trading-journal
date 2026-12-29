"use client";

import { useEffect, useRef } from "react";

const SETTLE_DELAY = 120;
/** Beyond this distance the scroll jumps instead of crossing every page. */
const SMOOTH_PAGES = 3;
/** Part of a page under which the scroll has arrived. */
const ARRIVED = 0.02;

/**
 * A snap scroller whose pages all fill it. Only the user's own scrolling is
 * reported, so that two scrollers can drive each other without a loop.
 * On the "x" axis the scroller must be `dir="rtl"`: page 0 is on the right.
 */
export function useSnapScroll(
  axis: "x" | "y",
  /** Called on each page crossed. */
  onPage: (page: number) => void,
  /** Called once the user's scroll is over. */
  onSettle?: (page: number) => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  /** Where `goTo` heads or has arrived, until the user leaves that page. */
  const target = useRef<number | null>(null);
  const arrived = useRef(false);
  const touching = useRef(false);
  const moved = useRef(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** Exact sizes: a rounded one drifts over a long history. */
  function measure() {
    const rect = ref.current?.getBoundingClientRect();
    const size = (axis === "x" ? rect?.width : rect?.height) ?? 0;
    const offset =
      axis === "x"
        ? -(ref.current?.scrollLeft ?? 0)
        : (ref.current?.scrollTop ?? 0);
    return { size, position: size ? Math.max(0, offset) / size : 0 };
  }

  function currentPage() {
    return Math.round(measure().position);
  }

  function goTo(page: number) {
    const { size, position } = measure();
    // The view can be mounted but hidden.
    if (!size) return;
    const distance = Math.abs(position - page);
    target.current = page;
    arrived.current = distance < ARRIVED;
    moved.current = false;
    if (arrived.current) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollTo({
      [axis === "x" ? "left" : "top"]: (axis === "x" ? -page : page) * size,
      behavior: calm || distance > SMOOTH_PAGES ? "auto" : "smooth",
    });
  }

  function settleSoon() {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (touching.current || target.current !== null) return;
      moved.current = false;
      onSettle?.(currentPage());
    }, SETTLE_DELAY);
  }

  function release() {
    touching.current = false;
    if (moved.current) settleSoon();
  }

  return {
    ref,
    goTo,
    currentPage,
    /** The user is scrolling, or has just stopped. */
    isBusy: () => touching.current || moved.current,
    handlers: {
      onScroll: () => {
        const { size, position } = measure();
        if (!size) return;
        if (target.current !== null) {
          const near = Math.abs(position - target.current) < ARRIVED;
          if (near) arrived.current = true;
          // The browser still sends a few events after the arrival.
          if (near || !arrived.current) return;
          target.current = null;
        }
        moved.current = true;
        onPage(Math.round(position));
        settleSoon();
      },
      onTouchStart: () => {
        touching.current = true;
        target.current = null;
      },
      onTouchEnd: release,
      onTouchCancel: release,
      onWheel: () => {
        target.current = null;
      },
    },
  };
}
