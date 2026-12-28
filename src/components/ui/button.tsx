import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-[15px] font-medium disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        /** The one filled button of a screen. */
        primary:
          "h-11 bg-primary-solid px-5 text-on-primary hover:brightness-110",
        /** Everything else: plain text. */
        text: "h-11 text-foreground hover:text-primary",
        quiet: "h-11 text-muted hover:text-foreground",
        destructive: "h-11 text-negative hover:brightness-125",
      },
    },
    defaultVariants: { variant: "text" },
  },
);

export function Button({
  className,
  variant,
  asChild,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(variants({ variant }), className)} {...props} />;
}
