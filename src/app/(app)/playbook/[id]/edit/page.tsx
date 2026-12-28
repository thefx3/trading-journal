import { notFound } from "next/navigation";
import { deletePlaybookChapter } from "@/app/actions/playbook";
import { Page } from "@/components/layout/page";
import { ChapterEditor } from "@/components/playbook/chapter-editor";
import { Button } from "@/components/ui/button";
import { getPlaybookChapter } from "@/lib/supabase/queries";

export default async function EditPlaybookChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const chapter = await getPlaybookChapter(id);
  if (!chapter) notFound();
  return (
    <Page
      title="Edit chapter"
      back={{ href: `/playbook/${chapter.id}`, label: chapter.title }}
      actions={
        <form action={deletePlaybookChapter}>
          <input type="hidden" name="chapterId" value={chapter.id} />
          <Button type="submit" variant="destructive">
            Delete chapter
          </Button>
        </form>
      }
    >
      <ChapterEditor chapter={chapter} />
    </Page>
  );
}
