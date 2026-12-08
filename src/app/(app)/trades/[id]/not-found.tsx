import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <h1 className="text-2xl font-semibold">Trade not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          It may have been deleted or you may not have access.
        </p>
        <Button asChild className="mt-5">
          <Link href="/trades">Back to trades</Link>
        </Button>
      </div>
    </div>
  );
}
