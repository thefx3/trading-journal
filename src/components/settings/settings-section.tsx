import type { ReactNode } from "react";

/** One subject: what it is on the left, its controls on the right. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-14 gap-y-3 border-t border-border py-7 first:border-t-0 first:pt-2 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        <p className="mt-0.5 text-muted">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
