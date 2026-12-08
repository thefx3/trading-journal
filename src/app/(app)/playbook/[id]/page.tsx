import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ChapterViewer } from "@/components/playbook/chapter-viewer";
import { Button } from "@/components/ui/button";
import { getPlaybookChapter } from "@/lib/supabase/queries";

export default async function PlaybookChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const chapter = await getPlaybookChapter(id);
  if (!chapter) notFound();
  const slideCount = chapter.sections.reduce(
    (sum, section) => sum + section.slides.length,
    0,
  );
  const exampleCount = chapter.sections.filter(
    (section) => section.kind === "example",
  ).length;
  return (
    <>
      <PageHeader
        title={chapter.title}
        description={`${slideCount} slides · ${exampleCount} example${exampleCount === 1 ? "" : "s"}`}
        controls={false}
        backHref="/playbook"
      />
      <div className="mb-8 flex justify-end">
        <Button asChild variant="outline">
          <Link href={`/playbook/${chapter.id}/edit`}>
            <Pencil className="h-4 w-4" />
            Edit chapter
          </Link>
        </Button>
      </div>
      <ChapterViewer sections={chapter.sections} />
    </>
  );
}
