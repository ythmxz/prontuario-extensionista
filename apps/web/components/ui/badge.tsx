import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary dark:bg-primary/20 dark:text-blue-300",
        secondary: "bg-muted text-muted-foreground",
        success:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
        warning:
          "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
        orange:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300",
        destructive:
          "bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300",
        outline: "border border-border text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span style={{textWrap: "wrap"}} className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
