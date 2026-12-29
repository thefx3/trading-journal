"use client";

import Image from "next/image";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Trash2,
} from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  savePlaybookChapter,
  type PlaybookActionState,
} from "@/app/actions/playbook";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { EmptyState, FormMessage } from "@/components/ui/message";
import { uploadTooLarge } from "@/lib/images/upload-limit";
import type { PlaybookChapter, PlaybookSectionKind } from "@/types/database";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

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
  const [uploadError, setUploadError] = useState<string>();

  // Each preview keeps its whole file in memory until it is released.
  const previews = useRef(new Set<string>());
  function createPreview(file: File) {
    const url = URL.createObjectURL(file);
    previews.current.add(url);
    return url;
  }
  function releasePreview(url: string) {
    if (previews.current.delete(url)) URL.revokeObjectURL(url);
  }
  useEffect(() => {
    const urls = previews.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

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
      IMAGE_TYPES.includes(file.type),
    );
    if (!files.length) return;
    const added = files.map((file) => {
      const id = crypto.randomUUID();
      return { id, file, fileKey: `slide-${id}`, url: createPreview(file) };
    });
    updateSection(sectionId, (section) => ({
      ...section,
      slides: [...section.slides, ...added],
    }));
  }

  function removeSlide(sectionId: string, slideIndex: number) {
    const removed = sections.find(({ id }) => id === sectionId)?.slides[
      slideIndex
    ];
    if (removed) releasePreview(removed.url);
    updateSection(sectionId, (section) => ({
      ...section,
      slides: section.slides.filter((_, index) => index !== slideIndex),
    }));
  }

  function submit(form: HTMLFormElement) {
    const tooLarge = uploadTooLarge([
      ...(cover.file ? [cover.file] : []),
      ...sections.flatMap(({ slides }) =>
        slides.flatMap((slide) => slide.file ?? []),
      ),
    ]);
    setUploadError(tooLarge);
    if (tooLarge) return;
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
      className="grid gap-10"
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      {chapter ? (
        <input type="hidden" name="chapterId" value={chapter.id} />
      ) : null}
      <div className="grid items-start gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <Field label="Chapter title">
            <Input
              name="title"
              required
              maxLength={120}
              defaultValue={chapter?.title ?? ""}
              placeholder="Fractal Model 1D, 1H, 5min"
              aria-invalid={Boolean(state?.fieldErrors?.title)}
              className="h-12 text-xl"
            />
          </Field>
          <p className="mt-3 max-w-xl text-muted">
            Without a cover, the first course slide is used.
          </p>
        </div>
        {cover.url ? (
          <div className="relative aspect-[16/9] overflow-hidden rounded-card border border-border bg-panel">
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
                releasePreview(cover.url!);
                setCover({ url: null, removed: true });
              }}
              className="icon-button absolute right-2 top-2 bg-background!"
            >
              <Trash2 aria-hidden className="size-4" />
            </button>
          </div>
        ) : (
          <label className="drop-zone relative aspect-[16/9]">
            <span className="font-medium">Add a cover</span>
            <span className="text-sm text-muted">
              PNG, JPEG or WebP, 15 MB max
            </span>
            <input
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setCover({
                  url: createPreview(file),
                  file,
                  removed: false,
                });
                event.target.value = "";
              }}
            />
          </label>
        )}
      </div>

      {sections.map((section, sectionIndex) => (
        <section key={section.id}>
          <header className="mb-3 flex min-h-11 items-center gap-1">
            {section.kind === "course" ? (
              <h2 className="text-[17px] font-semibold tracking-[-0.01em]">
                Course
              </h2>
            ) : (
              <Input
                value={section.title}
                maxLength={120}
                aria-label={`Example ${sectionIndex} title`}
                placeholder={`Example ${sectionIndex}, optional title`}
                onChange={(event) =>
                  updateSection(section.id, (current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className="mr-auto max-w-md text-[17px] font-semibold"
              />
            )}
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
                  className="icon-button"
                >
                  <ArrowUp aria-hidden className="size-4" />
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
                  className="icon-button"
                >
                  <ArrowDown aria-hidden className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Delete example"
                  onClick={() => {
                    section.slides.forEach(({ url }) => releasePreview(url));
                    setSections((current) =>
                      current.filter((item) => item.id !== section.id),
                    );
                  }}
                  className="icon-button text-negative"
                >
                  <Trash2 aria-hidden className="size-4" />
                </button>
              </>
            ) : null}
          </header>
          {section.slides.length ? (
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {section.slides.map((slide, slideIndex) => (
                <figure
                  key={slide.id}
                  className="overflow-hidden rounded-card border border-border bg-panel"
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
                  <figcaption className="flex items-center justify-between border-t border-border bg-background py-1 pl-3 pr-1 text-sm text-muted">
                    {slideIndex + 1}
                    <div className="flex text-foreground">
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
                        className="icon-button"
                      >
                        <ArrowLeft aria-hidden className="size-4" />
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
                        className="icon-button"
                      >
                        <ArrowRight aria-hidden className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete slide"
                        onClick={() => removeSlide(section.id, slideIndex)}
                        className="icon-button text-negative"
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <EmptyState className="min-h-32 rounded-card border border-border text-base">
              No slides yet
            </EmptyState>
          )}
          <label className="relative mt-1 flex h-11 w-fit items-center font-medium text-primary focus-within:underline">
            Add slides
            <input
              type="file"
              multiple
              accept={IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={(event) => {
                addSlides(section.id, event.target.files);
                event.target.value = "";
              }}
            />
          </label>
        </section>
      ))}

      <Button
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
        className="w-fit"
      >
        Add an example
      </Button>

      {uploadError || state?.error ? (
        <FormMessage tone="error">{uploadError ?? state?.error}</FormMessage>
      ) : null}
      <div className="sticky bottom-0 z-20 -mx-5 flex justify-end border-t border-border bg-background px-5 py-3 max-lg:bottom-[calc(var(--mobile-nav)+env(safe-area-inset-bottom))] lg:-mx-10 lg:px-10">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : chapter ? "Save changes" : "Create chapter"}
        </Button>
      </div>
    </form>
  );
}
