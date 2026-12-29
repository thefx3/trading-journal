"use client";

import { useEffect, useState } from "react";
import { FormMessage } from "@/components/ui/message";
import { TextPopover } from "@/components/ui/text-popover";
import {
  removeSlides,
  savedSlideFiles,
  saveSlides,
  slideFile,
} from "@/lib/offline/slides";
import { countLabel } from "@/lib/trading/format";
import { cn } from "@/lib/utils";

type Section = { id: string; title: string; slides: string[] };
type Chapter = { id: string; title: string; sections: Section[] };
/** The part of a chapter that a checkbox stands for. */
type Part = { chapter: Chapter; slides: string[] };

const slidesOf = ({ sections }: Chapter) =>
  sections.flatMap(({ slides }) => slides);
const wholeChapter = (chapter: Chapter): Part => ({
  chapter,
  slides: slidesOf(chapter),
});

/** Chooses what stays readable offline: everything, a chapter or a section. */
export function OfflineChapters({ chapters }: { chapters: Chapter[] }) {
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    savedSlideFiles().then(setSaved, () => {});
  }, []);

  const isSaved = (slide: string) => saved.has(slideFile(slide));

  async function toggle(parts: Part[]) {
    const missing = parts
      .map(({ chapter, slides }) => ({
        chapter,
        slides: slides.filter((slide) => !isSaved(slide)),
      }))
      .filter(({ slides }) => slides.length);
    setError(undefined);
    if (missing.length && !navigator.onLine) {
      setError("Connect to the internet to save slides.");
      return;
    }
    setProgress({
      done: 0,
      total: missing.reduce((sum, { slides }) => sum + slides.length, 0),
    });
    try {
      for (const { chapter, slides } of missing) {
        const ok = await saveSlides(chapter.id, slides, () =>
          setProgress(
            (current) => current && { ...current, done: current.done + 1 },
          ),
        );
        if (!ok) throw new Error("Not saved");
      }
      // Everything was there already: the box is being cleared.
      if (!missing.length)
        for (const { chapter, slides } of parts) {
          const removed = new Set(slides);
          const all = slidesOf(chapter);
          const last = !all.some(
            (slide) => isSaved(slide) && !removed.has(slide),
          );
          await removeSlides(chapter.id, last ? all : slides, last);
        }
    } catch {
      setError(
        "Some slides could not be saved. Reload the page and try again.",
      );
    }
    setSaved(await savedSlideFiles().catch(() => new Set<string>()));
    setProgress(undefined);
  }

  if (!chapters.length) return null;
  const box = (label: string, parts: Part[], className?: string) => {
    const slides = parts.flatMap((part) => part.slides);
    const count = slides.filter(isSaved).length;
    return (
      <label className={cn("flex min-h-11 items-center gap-3 px-2", className)}>
        <input
          type="checkbox"
          checked={count === slides.length}
          ref={(input) => {
            if (input) input.indeterminate = count > 0 && count < slides.length;
          }}
          disabled={Boolean(progress)}
          onChange={() => void toggle(parts)}
          className="size-[18px] shrink-0 accent-primary-solid"
        />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className="shrink-0 text-sm font-normal text-muted">
          {countLabel(slides.length, "slide")}
        </span>
      </label>
    );
  };
  const allSlides = chapters.flatMap(slidesOf);
  const savedCount = allSlides.filter(isSaved).length;

  return (
    <div className="-mt-2 mb-3 flex items-center justify-between gap-4 text-muted">
      <TextPopover
        label="Save offline"
        className="max-h-[min(440px,var(--radix-popover-content-available-height))] w-80 overflow-y-auto"
      >
        {box("Whole playbook", chapters.map(wholeChapter), "font-medium")}
        {chapters.map((chapter) => (
          <div key={chapter.id} className="border-t border-border">
            {box(chapter.title, [wholeChapter(chapter)], "font-medium")}
            {chapter.sections.length > 1
              ? chapter.sections.map((section) => (
                  <div key={section.id}>
                    {box(
                      section.title,
                      [{ chapter, slides: section.slides }],
                      "pl-9",
                    )}
                  </div>
                ))
              : null}
          </div>
        ))}
        {error ? (
          <FormMessage tone="error" className="px-2 pt-2">
            {error}
          </FormMessage>
        ) : null}
      </TextPopover>
      <p role="status" className="text-sm">
        {progress?.total
          ? `Saving ${progress.done} of ${progress.total}`
          : savedCount
            ? `${savedCount} of ${countLabel(allSlides.length, "slide")} saved`
            : null}
      </p>
    </div>
  );
}
