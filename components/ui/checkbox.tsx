import * as React from "react";
import { cn } from "@/lib/utils";

export type CheckboxProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
>;

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, ...props }, ref) => (
    <div className="relative flex h-4 w-4 items-center justify-center">
      <input
        type="checkbox"
        ref={ref}
        className={cn(
          "peer h-4 w-4 shrink-0 cursor-pointer appearance-none rounded border border-outline bg-surface-container-lowest checked:border-secondary checked:bg-secondary focus:ring-2 focus:ring-secondary focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 [&:checked+*]:opacity-0",
          className,
        )}
        {...props}
      />
      <svg
        viewBox="0 0 12 12"
        aria-hidden="true"
        className="pointer-events-none absolute h-3 w-3 text-on-secondary opacity-0 transition-opacity peer-checked:opacity-100"
      >
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2 6.5 4.5 9 10 3.5"
        />
      </svg>
    </div>
  ),
);
Checkbox.displayName = "Checkbox";

export { Checkbox };