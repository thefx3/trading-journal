import { notFound } from "next/navigation";
import { deletePlaybookChapter } from "@/app/actions/playbook";
import { PageHeader } from "@/components/layout/page-header";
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
    <>
      <PageHeader
        title="Edit chapter"
        description={chapter.title}
        controls={false}
        backHref={`/playbook/${chapter.id}`}
      />
      <div className="mb-6 flex justify-end">
        <form action={deletePlaybookChapter}>
          <input type="hidden" name="chapterId" value={chapter.id} />
          <Button type="submit" variant="destructive">
            Delete chapter
          </Button>
        </form>
      </div>
      <ChapterEditor chapter={chapter} />
    </>
  );
}
