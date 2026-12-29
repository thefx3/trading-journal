"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/message";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <EmptyState className="min-h-[60vh]">
      <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
        Your data could not be loaded.
      </h1>
      <p className="mx-auto mt-2 max-w-md">{error.message}</p>
      <Button variant="primary" className="mt-5" onClick={reset}>
        Try again
      </Button>
    </EmptyState>
  );
}
