import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonVariants } from "@/components/ui/button";
import { AdminDataCard, thBase, tdBase } from "@/components/admin/admin-data-card";
import { getAllDiseases, getAllGuidance } from "@/lib/db";
import { cn } from "@/lib/utils";

function severityPill(severity: string) {
  const map: Record<string, string> = {
    HIGH: "bg-error-container/40 text-on-error-container",
    MODERATE: "bg-tertiary-fixed text-on-tertiary-container",
    LOW: "bg-secondary-container/30 text-on-secondary-container",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 font-label-sm font-medium",
        map[severity],
      )}
    >
      {severity.charAt(0) + severity.slice(1).toLowerCase()}
    </span>
  );
}

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Diseases — PHC DSS",
};

export default async function AdminDiseasesPage() {
  const [diseases, guidance] = await Promise.all([getAllDiseases(), getAllGuidance()]);
  return (
    <div className="w-full">
      <PageHeader
        title="Disease Library"
        description="Curated condition knowledge base powering the diagnostic engine."
      >
        <Link href="/admin/diseases" className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="h-4 w-4" /> Add disease
        </Link>
      </PageHeader>

      <AdminDataCard
        title="Conditions"
        description="Each disease carries its own weighted rule set and management guidance."
        meta={
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {diseases.length} conditions
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thBase()}>Disease</th>
                <th className={thBase()}>Category</th>
                <th className={thBase()}>Severity</th>
                <th className={thBase("text-center")}>Rules</th>
                <th className={thBase("text-center")}>Guidance</th>
                <th className={thBase("text-right")}>Status</th>
              </tr>
            </thead>
            <tbody>
              {diseases.map((d) => {
                const guidanceCount = guidance.filter(
                  (g) => g.diseaseId === d.id,
                ).length;
                return (
                  <tr
                    key={d.id}
                    className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low"
                  >
                    <td className={tdBase()}>
                      <div className="flex flex-col">
                        <span className="font-headline-sm text-on-surface">
                          {d.name}
                        </span>
                        <span className="max-w-md truncate font-body-sm text-on-surface-variant">
                          {d.description}
                        </span>
                      </div>
                    </td>
                    <td className={tdBase("font-medium text-on-surface")}>
                      {d.category}
                    </td>
                    <td className={tdBase()}>{severityPill(d.severity)}</td>
                    <td className={tdBase("text-center font-code-metric")}>
                      {d.rules.length}
                    </td>
                    <td className={tdBase("text-center font-code-metric")}>
                      {guidanceCount}
                    </td>
                    <td className={tdBase("text-right")}>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container/30 px-2.5 py-0.5 font-label-sm font-medium text-on-secondary-container">
                        <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                        Active
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AdminDataCard>
    </div>
  );
}