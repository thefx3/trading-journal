"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { PlaybookSection } from "@/types/database";

function SectionCarousel({
  section,
  number,
}: {
  section: PlaybookSection;
  number?: number;
}) {
  const slides = section.slides.filter((slide) => slide.signed_url);
  const [active, setActive] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const current = slides[active];

  useEffect(() => {
    if (!fullscreen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
      if (event.key === "ArrowLeft")
        setActive((value) => Math.max(0, value - 1));
      if (event.key === "ArrowRight")
        setActive((value) => Math.min(slides.length - 1, value + 1));
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [fullscreen, slides.length]);

  return (
    <section className="min-w-0">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="section-kicker text-primary">
            {section.kind === "course" ? "Course" : `Example ${number}`}
          </p>
          <h2 className="mt-1 text-lg font-semibold sm:text-xl">
            {section.kind === "course"
              ? "Core lesson"
              : section.title || `Example ${number}`}
          </h2>
        </div>
        <span className="text-sm tabular-nums text-muted">
          {slides.length ? active + 1 : 0} / {slides.length} slides
        </span>
      </header>
      {current?.signed_url ? (
        <>
          <div className="surface relative overflow-hidden bg-chart-frame">
            <button
              type="button"
              aria-label="Open slide fullscreen"
              onClick={() => setFullscreen(true)}
              className="group relative block aspect-[16/9] w-full cursor-zoom-in"
            >
              <Image
                src={current.signed_url}
                alt={`Slide ${active + 1}`}
                fill
                priority={section.kind === "course" && active === 0}
                sizes="(max-width: 1024px) 100vw, 1200px"
                className="object-contain"
              />
              <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-md border border-white/15 bg-black/65 text-white opacity-80 transition group-hover:opacity-100">
                <Maximize2 className="h-4 w-4" />
              </span>
            </button>
            {active > 0 ? (
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => setActive((value) => value - 1)}
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-md border border-white/15 bg-black/65 text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : null}
            {active < slides.length - 1 ? (
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setActive((value) => value + 1)}
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-md border border-white/15 bg-black/65 text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            ) : null}
          </div>
          {slides.length > 1 ? (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Open slide ${index + 1}`}
                  aria-pressed={index === active}
                  onClick={() => setActive(index)}
                  className={cn(
                    "relative aspect-[16/9] cursor-pointer overflow-hidden rounded-md border bg-chart-frame transition",
                    index === active
                      ? "border-primary ring-2 ring-primary/20"
                      : "border-border opacity-65 hover:opacity-100",
                  )}
                >
                  <Image
                    src={slide.signed_url!}
                    alt=""
                    fill
                    sizes="180px"
                    className="object-contain"
                  />
                  <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                    {index + 1}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-border text-sm text-muted">
          No slides in this section.
        </div>
      )}

      {fullscreen && current?.signed_url ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Slide ${active + 1}`}
          className="fixed inset-0 z-[100] grid place-items-center bg-background/85 p-4 backdrop-blur-lg sm:p-8"
          onClick={() => setFullscreen(false)}
        >
          <button
            type="button"
            aria-label="Close fullscreen"
            onClick={() => setFullscreen(false)}
            className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-md border border-border bg-background/90 sm:right-8 sm:top-8"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative aspect-[16/9] max-h-[88vh] w-full max-w-[1600px]"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={current.signed_url}
              alt={`Slide ${active + 1}`}
              fill
              sizes="100vw"
              className="object-contain"
              priority
            />
          </div>
          {active > 0 ? (
            <button
              type="button"
              aria-label="Previous slide"
              onClick={(event) => {
                event.stopPropagation();
                setActive((value) => value - 1);
              }}
              className="absolute left-2 grid h-11 w-11 place-items-center rounded-md border border-border bg-background/85 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          ) : null}
          {active < slides.length - 1 ? (
            <button
              type="button"
              aria-label="Next slide"
              onClick={(event) => {
                event.stopPropagation();
                setActive((value) => value + 1);
              }}
              className="absolute right-2 grid h-11 w-11 place-items-center rounded-md border border-border bg-background/85 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export function ChapterViewer({ sections }: { sections: PlaybookSection[] }) {
  const numberedSections = sections.map((section, index) => ({
    section,
    number:
      section.kind === "example"
        ? sections.slice(0, index + 1).filter((item) => item.kind === "example")
            .length
        : undefined,
  }));
  return (
    <div className="grid gap-12 sm:gap-16">
      {numberedSections.map(({ section, number }) => (
        <SectionCarousel key={section.id} section={section} number={number} />
      ))}
    </div>
  );
}
