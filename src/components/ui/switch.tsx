import { cn } from "@/lib/utils";

export function Switch({
  label,
  checked,
  onChange,
  className,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 font-medium",
        checked ? "text-foreground" : "text-muted hover:text-foreground",
        className,
      )}
    >
      {label}
      <span
        aria-hidden
        className={cn(
          "flex h-5 w-[34px] rounded-full p-0.5 transition-colors",
          checked ? "bg-primary-solid" : "bg-muted/45",
        )}
      >
        <span
          className={cn(
            "size-4 rounded-full bg-white transition-transform",
            checked && "translate-x-3.5",
          )}
        />
      </span>
    </button>
  );
}
