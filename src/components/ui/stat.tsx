import type { ReactNode } from "react";

/** A figure above its label. Belongs in a `<dl>`. */
export function Stat({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="whitespace-nowrap text-sm text-muted">{label}</dt>
      <dd className="text-[22px] font-medium leading-tight tracking-[-0.02em] tabular-nums">
        {children}
      </dd>
    </div>
  );
}
