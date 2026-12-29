import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/message";

export default function NotFound() {
  return (
    <EmptyState className="min-h-[60vh]">
      <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
        Trade not found
      </h1>
      <p className="mt-2">
        It may have been deleted or you may not have access.
      </p>
      <Button asChild variant="primary" className="mt-5">
        <Link href="/trades">Back to trades</Link>
      </Button>
    </EmptyState>
  );
}
