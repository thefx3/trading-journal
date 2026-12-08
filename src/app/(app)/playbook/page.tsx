import Link from "next/link";
import { Plus } from "lucide-react";
import { ChapterGrid } from "@/components/playbook/chapter-grid";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getPlaybookChapters } from "@/lib/supabase/queries";

export default async function PlaybookPage() {
  const chapters = await getPlaybookChapters();
  return (
    <>
      <PageHeader
        title="Playbook"
        description="Build your model as structured courses and reviewed examples."
        showAddTrade={false}
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {chapters.length} chapter{chapters.length === 1 ? "" : "s"}
        </p>
        <Button asChild variant="primary">
          <Link href="/playbook/new">
            <Plus className="h-4 w-4" />
            New chapter
          </Link>
        </Button>
      </div>
      <ChapterGrid chapters={chapters} />
    </>
  );
}
