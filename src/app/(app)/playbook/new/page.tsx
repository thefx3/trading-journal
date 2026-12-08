import { PageHeader } from "@/components/layout/page-header";
import { ChapterEditor } from "@/components/playbook/chapter-editor";

export default function NewPlaybookChapterPage() {
  return (
    <>
      <PageHeader
        title="New chapter"
        description="Add the course first, then document as many examples as you need."
        controls={false}
        backHref="/playbook"
      />
      <ChapterEditor />
    </>
  );
}
