import { Page } from "@/components/layout/page";
import { ChapterEditor } from "@/components/playbook/chapter-editor";

export default function NewPlaybookChapterPage() {
  return (
    <Page title="New chapter" back={{ href: "/playbook", label: "Playbook" }}>
      <ChapterEditor />
    </Page>
  );
}
