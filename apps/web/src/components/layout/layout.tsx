import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Reusable layout primitives so no screen repeats raw flex/container markup.
 * All spacing is token/rem-based via the Tailwind scale.
 */

export function Container({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("container max-w-2xl py-6", className)} {...props} />;
}

const stackVariants = cva("flex flex-col", {
  variants: {
    gap: { none: "gap-0", sm: "gap-2", md: "gap-4", lg: "gap-6" },
  },
  defaultVariants: { gap: "md" },
});

export interface StackProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof stackVariants> {}

export function Stack({ className, gap, ...props }: StackProps) {
  return <div className={cn(stackVariants({ gap }), className)} {...props} />;
}

const rowVariants = cva("flex flex-row", {
  variants: {
    gap: { none: "gap-0", sm: "gap-2", md: "gap-4", lg: "gap-6" },
    align: { start: "items-start", center: "items-center", end: "items-end" },
    justify: {
      start: "justify-start",
      between: "justify-between",
      center: "justify-center",
      end: "justify-end",
    },
  },
  defaultVariants: { gap: "md", align: "center", justify: "start" },
});

export interface RowProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof rowVariants> {}

export function Row({ className, gap, align, justify, ...props }: RowProps) {
  return (
    <div className={cn(rowVariants({ gap, align, justify }), className)} {...props} />
  );
}
