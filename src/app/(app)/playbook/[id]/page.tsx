import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/layout/page";
import { ChapterViewer } from "@/components/playbook/chapter-viewer";
import { Button } from "@/components/ui/button";
import { chapterSummary } from "@/lib/playbook";
import { getPlaybookChapter } from "@/lib/supabase/queries";

export default async function PlaybookChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const chapter = await getPlaybookChapter(id);
  if (!chapter) notFound();
  return (
    <Page
      title={chapter.title}
      meta={chapterSummary(chapter)}
      back={{ href: "/playbook", label: "Playbook" }}
      actions={
        <Button asChild>
          <Link href={`/playbook/${chapter.id}/edit`}>Edit chapter</Link>
        </Button>
      }
    >
      <ChapterViewer sections={chapter.sections} />
    </Page>
  );
}
