import Link from "next/link";
import { Page } from "@/components/layout/page";
import { ChapterGrid } from "@/components/playbook/chapter-grid";
import { Button } from "@/components/ui/button";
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
      <ChapterGrid chapters={chapters} />
    </Page>
  );
}
