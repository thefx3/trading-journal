import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full min-w-0 rounded-none border-b border-border bg-transparent text-base outline-none placeholder:text-muted focus:border-primary disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/** Label above an underlined input. */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm text-muted">
      {label}
      {hint ? <span className="ml-2">({hint})</span> : null}
      <span className="block text-foreground">{children}</span>
    </label>
  );
}

/** Label on the left, control on the right. */
export function Row({
  label,
  divided = false,
  children,
}: {
  label: ReactNode;
  divided?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[50px] items-center justify-between gap-4",
        divided && "border-b border-border",
      )}
    >
      <span className="text-muted">{label}</span>
      {children}
    </div>
  );
}
