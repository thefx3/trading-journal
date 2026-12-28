"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { FullScreenDialog } from "@/components/ui/full-screen-dialog";
import { EmptyState } from "@/components/ui/message";
import { countLabel } from "@/lib/trading/format";
import { cn } from "@/lib/utils";
import type { PlaybookSection } from "@/types/database";

/** Titles, displayable slides and position of each section in the chapter. */
function listSections(sections: PlaybookSection[]) {
  const entries = [];
  let examples = 0;
  let firstIndex = 0;
  for (const section of sections) {
    if (section.kind === "example") examples += 1;
    const slides = section.slides.filter((slide) => slide.signed_url);
    entries.push({
      id: section.id,
      title:
        section.kind === "course"
          ? "Course"
          : section.title || `Example ${examples}`,
      slides,
      firstIndex,
    });
    firstIndex += slides.length;
  }
  return entries;
}

/** The sections on the left, one large slide on the right. */
export function ChapterViewer({ sections }: { sections: PlaybookSection[] }) {
  const [active, setActive] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const entries = listSections(sections);
  // One continuous sequence, so that the arrows go through the whole chapter.
  const slides = entries.flatMap((entry) => entry.slides);
  const current = slides[active];
  const section = entries.findLast(
    (entry) => entry.slides.length && entry.firstIndex <= active,
  );
  if (!current || !section)
    return <EmptyState>No slides in this chapter</EmptyState>;

  const position = `${active - section.firstIndex + 1} of ${section.slides.length}`;
  const label = `${section.title}, slide ${position}`;
  const previous = active > 0 ? () => setActive(active - 1) : undefined;
  const next =
    active < slides.length - 1 ? () => setActive(active + 1) : undefined;

  return (
    <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav
        aria-label="Sections"
        className="-mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:grid lg:content-start lg:px-0"
      >
        {entries.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-current={entry === section ? "true" : undefined}
            disabled={!entry.slides.length}
            onClick={() => setActive(entry.firstIndex)}
            className={cn(
              "shrink-0 rounded-[11px] px-3 py-2 text-left max-lg:max-w-60",
              entry === section
                ? "bg-selection"
                : "enabled:hover:bg-panel disabled:text-muted",
            )}
          >
            <span className="block truncate font-medium">{entry.title}</span>
            <span className="block text-sm text-muted">
              {countLabel(entry.slides.length, "slide")}
            </span>
          </button>
        ))}
      </nav>
      <div className="min-w-0">
        <button
          type="button"
          aria-label="Open slide fullscreen"
          onClick={() => setFullscreen(true)}
          className="relative block aspect-[16/9] w-full cursor-zoom-in! overflow-hidden rounded-card border border-border bg-panel"
        >
          <Image
            src={current.signed_url!}
            alt={label}
            fill
            priority={active === 0}
            sizes="(max-width: 1023px) 100vw, 75vw"
            className="object-contain"
          />
        </button>
        <div className="mt-2 flex items-center justify-between">
          <p aria-live="polite" className="text-muted">
            {position}
          </p>
          <div>
            <button
              type="button"
              aria-label="Previous slide"
              disabled={!previous}
              onClick={previous}
              className="icon-button"
            >
              <ChevronLeft aria-hidden className="size-[18px]" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              disabled={!next}
              onClick={next}
              className="icon-button"
            >
              <ChevronRight aria-hidden className="size-[18px]" />
            </button>
          </div>
        </div>
        {section.slides.length > 1 ? (
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-8">
            {section.slides.map((slide, index) => {
              const slideIndex = section.firstIndex + index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Open slide ${index + 1}`}
                  aria-pressed={slideIndex === active}
                  onClick={() => setActive(slideIndex)}
                  className={cn(
                    "relative aspect-[16/9] overflow-hidden rounded-md border bg-panel",
                    slideIndex === active
                      ? "border-primary ring-1 ring-primary"
                      : "border-border hover:border-muted",
                  )}
                >
                  <Image
                    src={slide.signed_url!}
                    alt=""
                    fill
                    sizes="180px"
                    className="object-contain"
                  />
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      {fullscreen ? (
        <FullScreenDialog
          title={label}
          item="slide"
          onClose={() => setFullscreen(false)}
          onPrevious={previous}
          onNext={next}
        >
          <div className="relative m-2 min-h-0 flex-1">
            <Image
              src={current.signed_url!}
              alt={label}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          <div className="flex h-14 shrink-0 items-center justify-between px-3 lg:hidden">
            <button
              type="button"
              aria-label="Previous slide"
              disabled={!previous}
              onClick={previous}
              className="icon-button"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              disabled={!next}
              onClick={next}
              className="icon-button"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        </FullScreenDialog>
      ) : null}
    </div>
  );
}
