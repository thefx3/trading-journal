import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Images } from "lucide-react";
import type { PlaybookChapter } from "@/types/database";

export function ChapterGrid({ chapters }: { chapters: PlaybookChapter[] }) {
  if (!chapters.length)
    return (
      <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-primary/20 text-center">
        <div>
          <BookOpen className="mx-auto mb-3 h-7 w-7 text-primary" />
          <p className="font-medium">Your playbook is ready to be built.</p>
          <p className="mt-1 text-sm text-muted">
            Create a chapter and import your first course slides.
          </p>
        </div>
      </div>
    );
  return (
    <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      {chapters.map((chapter, index) => {
        const slideCount = chapter.sections.reduce(
          (sum, section) => sum + section.slides.length,
          0,
        );
        const exampleCount = chapter.sections.filter(
          (section) => section.kind === "example",
        ).length;
        return (
          <Link
            key={chapter.id}
            href={`/playbook/${chapter.id}`}
            className="surface group overflow-hidden transition hover:-translate-y-0.5 hover:border-primary/25"
          >
            <div className="relative aspect-[16/9] bg-chart-frame">
              {chapter.cover_url ? (
                <Image
                  src={chapter.cover_url}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1536px) 50vw, 33vw"
                  className="object-contain transition duration-300 group-hover:scale-[1.015]"
                />
              ) : (
                <div className="grid h-full place-items-center bg-gradient-to-br from-primary/10 to-transparent">
                  <BookOpen className="h-8 w-8 text-primary/70" />
                </div>
              )}
              <span className="absolute left-3 top-3 rounded-md border border-white/10 bg-black/65 px-2 py-1 text-xs font-medium text-white">
                Chapter {index + 1}
              </span>
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold leading-6 sm:text-lg">
                  {chapter.title}
                </h2>
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted transition group-hover:text-primary" />
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Images className="h-4 w-4" /> {slideCount} slides
                </span>
                <span>
                  {exampleCount} example{exampleCount === 1 ? "" : "s"}
                </span>
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
