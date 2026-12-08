"use client";

import Image from "next/image";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import {
  savePlaybookChapter,
  type PlaybookActionState,
} from "@/app/actions/playbook";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import type { PlaybookChapter, PlaybookSectionKind } from "@/types/database";

type EditorSlide = {
  id: string;
  url: string;
  file?: File;
  fileKey?: string;
};

type EditorSection = {
  id: string;
  kind: PlaybookSectionKind;
  title: string;
  slides: EditorSlide[];
};

function initialSections(chapter?: PlaybookChapter | null): EditorSection[] {
  if (!chapter)
    return [{ id: crypto.randomUUID(), kind: "course", title: "", slides: [] }];
  return chapter.sections.map((section) => ({
    id: section.id,
    kind: section.kind,
    title: section.title ?? "",
    slides: section.slides.flatMap((slide) =>
      slide.signed_url ? [{ id: slide.id, url: slide.signed_url }] : [],
    ),
  }));
}

function moveItem<T>(items: T[], from: number, to: number) {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function ChapterEditor({
  chapter,
}: {
  chapter?: PlaybookChapter | null;
}) {
  const [state, formAction, pending] = useActionState<
    PlaybookActionState,
    FormData
  >(savePlaybookChapter, undefined);
  const [sections, setSections] = useState<EditorSection[]>(() =>
    initialSections(chapter),
  );
  const [cover, setCover] = useState<{
    url: string | null;
    file?: File;
    removed: boolean;
  }>({ url: chapter?.cover_url ?? null, removed: false });

  function updateSection(
    id: string,
    update: (section: EditorSection) => EditorSection,
  ) {
    setSections((current) =>
      current.map((section) => (section.id === id ? update(section) : section)),
    );
  }

  function addSlides(sectionId: string, fileList: FileList | null) {
    const files = Array.from(fileList ?? []).filter((file) =>
      ["image/png", "image/jpeg", "image/webp"].includes(file.type),
    );
    if (!files.length) return;
    updateSection(sectionId, (section) => ({
      ...section,
      slides: [
        ...section.slides,
        ...files.map((file) => {
          const id = crypto.randomUUID();
          return {
            id,
            file,
            fileKey: `slide-${id}`,
            url: URL.createObjectURL(file),
          };
        }),
      ],
    }));
  }

  function removeSlide(sectionId: string, slideIndex: number) {
    updateSection(sectionId, (section) => {
      const slide = section.slides[slideIndex];
      if (slide?.file) URL.revokeObjectURL(slide.url);
      return {
        ...section,
        slides: section.slides.filter((_, index) => index !== slideIndex),
      };
    });
  }

  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    data.set(
      "manifest",
      JSON.stringify(
        sections.map((section) => ({
          id: section.id,
          kind: section.kind,
          title: section.title,
          slides: section.slides.map((slide) => ({
            id: slide.id,
            fileKey: slide.fileKey,
          })),
        })),
      ),
    );
    data.set("removeCover", String(cover.removed));
    if (cover.file) data.set("cover", cover.file);
    for (const section of sections)
      for (const slide of section.slides)
        if (slide.file && slide.fileKey) data.set(slide.fileKey, slide.file);
    startTransition(() => formAction(data));
  }

  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      {chapter ? (
        <input type="hidden" name="chapterId" value={chapter.id} />
      ) : null}
      <section className="surface p-4 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,420px)] lg:items-start">
          <div>
            <label className="grid gap-2 text-sm font-medium text-secondary">
              Chapter title
              <Input
                name="title"
                required
                maxLength={120}
                defaultValue={chapter?.title ?? ""}
                placeholder="Fractal Model 1D — 1H — 5min"
                aria-invalid={Boolean(state?.fieldErrors?.title)}
              />
            </label>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              The cover introduces the chapter. If you leave it empty, the first
              course slide becomes the cover automatically.
            </p>
          </div>
          <div>
            {cover.url ? (
              <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border bg-chart-frame">
                <Image
                  src={cover.url}
                  alt="Chapter cover preview"
                  fill
                  unoptimized={cover.url.startsWith("blob:")}
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-contain"
                />
                <button
                  type="button"
                  aria-label="Remove cover"
                  onClick={() => {
                    if (cover.file) URL.revokeObjectURL(cover.url!);
                    setCover({ url: null, removed: true });
                  }}
                  className="absolute right-2 top-2 grid h-9 w-9 cursor-pointer place-items-center rounded-md border border-white/15 bg-black/70 text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="grid aspect-[16/9] cursor-pointer place-items-center rounded-lg border border-dashed border-primary/25 bg-primary/[0.025] text-center transition hover:bg-primary/[0.06]">
                <span>
                  <ImagePlus className="mx-auto mb-2 h-6 w-6 text-primary" />
                  <span className="block text-sm font-medium">Add a cover</span>
                  <span className="mt-1 block text-xs text-muted">
                    PNG, JPEG or WebP · 15 MB max
                  </span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setCover({
                      url: URL.createObjectURL(file),
                      file,
                      removed: false,
                    });
                    event.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        </div>
      </section>

      {sections.map((section, sectionIndex) => (
        <section key={section.id} className="surface overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-4 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              {section.kind === "course" ? (
                <>
                  <p className="section-kicker text-primary">Course</p>
                  <h2 className="mt-1 font-semibold">Core lesson</h2>
                </>
              ) : (
                <Input
                  value={section.title}
                  maxLength={120}
                  aria-label={`Example ${sectionIndex} title`}
                  placeholder={`Example ${sectionIndex} · optional title`}
                  onChange={(event) =>
                    updateSection(section.id, (current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className="max-w-md"
                />
              )}
            </div>
            <div className="flex items-center gap-1">
              {section.kind === "example" ? (
                <>
                  <button
                    type="button"
                    aria-label="Move example up"
                    disabled={sectionIndex <= 1}
                    onClick={() =>
                      setSections((current) =>
                        moveItem(current, sectionIndex, sectionIndex - 1),
                      )
                    }
                    className="control-square disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move example down"
                    disabled={sectionIndex === sections.length - 1}
                    onClick={() =>
                      setSections((current) =>
                        moveItem(current, sectionIndex, sectionIndex + 1),
                      )
                    }
                    className="control-square disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete example"
                    onClick={() =>
                      setSections((current) =>
                        current.filter((item) => item.id !== section.id),
                      )
                    }
                    className="control-square text-negative"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              ) : null}
            </div>
          </header>
          <div className="p-4 sm:p-6">
            {section.slides.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {section.slides.map((slide, slideIndex) => (
                  <figure
                    key={slide.id}
                    className="overflow-hidden rounded-lg border border-border bg-chart-frame"
                  >
                    <div className="relative aspect-[16/9]">
                      <Image
                        src={slide.url}
                        alt={`Slide ${slideIndex + 1}`}
                        fill
                        unoptimized={slide.url.startsWith("blob:")}
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                        className="object-contain"
                      />
                    </div>
                    <figcaption className="flex items-center justify-between border-t border-border bg-surface px-2 py-2">
                      <span className="pl-1 text-xs text-muted">
                        {slideIndex + 1}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          aria-label="Move slide left"
                          disabled={slideIndex === 0}
                          onClick={() =>
                            updateSection(section.id, (current) => ({
                              ...current,
                              slides: moveItem(
                                current.slides,
                                slideIndex,
                                slideIndex - 1,
                              ),
                            }))
                          }
                          className="icon-action disabled:opacity-25"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move slide right"
                          disabled={slideIndex === section.slides.length - 1}
                          onClick={() =>
                            updateSection(section.id, (current) => ({
                              ...current,
                              slides: moveItem(
                                current.slides,
                                slideIndex,
                                slideIndex + 1,
                              ),
                            }))
                          }
                          className="icon-action disabled:opacity-25"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete slide"
                          onClick={() => removeSlide(section.id, slideIndex)}
                          className="icon-action text-negative"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-muted">
                No slides yet.
              </p>
            )}
            <label className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-primary/20 bg-primary/[0.07] px-3.5 text-sm font-medium text-primary transition hover:bg-primary/[0.12]">
              <ImagePlus className="h-4 w-4" />
              Add slides
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => {
                  addSlides(section.id, event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
        </section>
      ))}

      <button
        type="button"
        onClick={() =>
          setSections((current) => [
            ...current,
            {
              id: crypto.randomUUID(),
              kind: "example",
              title: "",
              slides: [],
            },
          ])
        }
        className="grid min-h-24 cursor-pointer place-items-center rounded-xl border border-dashed border-primary/25 text-sm font-medium text-primary transition hover:bg-primary/[0.045]"
      >
        <span className="inline-flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add an example
        </span>
      </button>

      {state?.error ? (
        <p role="alert" className="form-error rounded-lg p-4 text-sm">
          {state.error}
        </p>
      ) : null}
      <div className="sticky bottom-3 z-20 flex justify-end rounded-xl border border-border bg-background/85 p-3 shadow-xl backdrop-blur-xl">
        <Button type="submit" variant="primary" size="lg" disabled={pending}>
          {pending ? "Saving…" : chapter ? "Save changes" : "Create chapter"}
        </Button>
      </div>
    </form>
  );
}
