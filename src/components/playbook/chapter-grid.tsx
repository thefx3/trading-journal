import Image from "next/image";
import Link from "next/link";
import { EmptyState } from "@/components/ui/message";
import { chapterSummary } from "@/lib/playbook";
import type { PlaybookChapter } from "@/types/database";

export function ChapterGrid({ chapters }: { chapters: PlaybookChapter[] }) {
  if (!chapters.length)
    return (
      <EmptyState>
        Create a chapter and import your first course slides
      </EmptyState>
    );
  return (
    <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
      {chapters.map((chapter) => (
        <Link
          key={chapter.id}
          href={`/playbook/${chapter.id}`}
          className="group"
        >
          <div className="relative aspect-[16/9] overflow-hidden rounded-card border border-border bg-panel group-hover:border-muted">
            {chapter.cover_url ? (
              <Image
                src={chapter.cover_url}
                alt=""
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                className="object-contain"
              />
            ) : (
              <span className="grid h-full place-items-center text-sm text-muted">
                No cover
              </span>
            )}
          </div>
          <h2 className="mt-3 text-[17px] font-semibold leading-snug tracking-[-0.01em]">
            {chapter.title}
          </h2>
          <p className="text-muted">{chapterSummary(chapter)}</p>
        </Link>
      ))}
    </div>
  );
}
