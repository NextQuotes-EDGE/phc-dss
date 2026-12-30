import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-secondary-container text-on-secondary-container",
        secondary: "bg-surface-container text-on-surface-variant",
        success: "bg-secondary-container text-on-secondary-container",
        warning: "bg-secondary-container text-on-secondary-container",
        danger: "bg-error-container text-on-error-container",
        info: "bg-secondary-container text-on-secondary-container",
        outline: "bg-transparent text-on-surface-variant ring-1 ring-inset ring-outline",
        neutral: "bg-surface-container-low text-on-surface-variant",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };