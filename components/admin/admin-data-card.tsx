import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminDataCard({
  title,
  description,
  meta,
  actions,
  children,
}: {
  title: string;
  description?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
      <div className="flex flex-col gap-3 border-b border-outline-variant p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-headline-md text-on-surface">{title}</h2>
            {meta}
          </div>
          {description ? (
            <p className="mt-0.5 font-body-sm text-on-surface-variant">
              {description}
            </p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

export function thBase(className?: string) {
  return cn(
    "whitespace-nowrap bg-surface-container px-4 py-3 text-left font-label-sm uppercase tracking-wider text-on-surface-variant first:pl-5 last:pr-5",
    className,
  );
}

export function tdBase(className?: string) {
  return cn("px-4 py-3 font-body-sm text-on-surface-variant first:pl-5 last:pr-5", className);
}