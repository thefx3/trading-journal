import Link from "next/link";
import { Page } from "@/components/layout/page";
import { ChapterGrid } from "@/components/playbook/chapter-grid";
import { OfflineChapters } from "@/components/playbook/offline-chapters";
import { Button } from "@/components/ui/button";
import { listSections } from "@/lib/playbook";
import { getPlaybookChapters } from "@/lib/supabase/queries";
import { countLabel } from "@/lib/trading/format";

export default async function PlaybookPage() {
  const chapters = await getPlaybookChapters();
  return (
    <Page
      title="Playbook"
      meta={chapters.length ? countLabel(chapters.length, "chapter") : null}
      actions={
        <Button asChild className="text-primary">
          <Link href="/playbook/new">New chapter</Link>
        </Button>
      }
    >
      <OfflineChapters
        chapters={chapters
          .map(({ id, title, sections }) => ({
            id,
            title,
            sections: listSections(sections)
              .filter(({ slides }) => slides.length)
              .map(({ id, title, slides }) => ({
                id,
                title,
                slides: slides.map((slide) => slide.signed_url!),
              })),
          }))
          .filter(({ sections }) => sections.length)}
      />
      <ChapterGrid chapters={chapters} />
    </Page>
  );
}
