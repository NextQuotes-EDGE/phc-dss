import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonVariants } from "@/components/ui/button";
import { AdminDataCard, thBase, tdBase } from "@/components/admin/admin-data-card";
import { getAllDiseases, getAllRuleVersions, getSymptomNames } from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Diagnostic Rules — PHC DSS",
};

export default async function AdminRulesPage() {
  const [ruleVersions, symptomName] = await Promise.all([
    getAllRuleVersions(),
    getSymptomNames(),
  ]);
  const activeRuleVersion = ruleVersions.find((v) => v.isActive);
  const rows = (await getAllDiseases()).flatMap((d) =>
    d.rules.map((r) => ({
      diseaseName: d.name,
      symptomName: symptomName[r.symptomId] ?? r.symptomId,
      weight: r.weight,
      importance: r.importance,
      version: activeRuleVersion?.version ?? "—",
    })),
  ).sort((a, b) => a.diseaseName.localeCompare(b.diseaseName) || b.weight - a.weight);

  return (
    <div className="w-full">
      <PageHeader
        title="Diagnostic Rules"
        description="Deterministic weight table applied by the DSS engine across conditions."
      >
        <Link href="/admin/rules" className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="h-4 w-4" /> Add rule
        </Link>
      </PageHeader>

      <AdminDataCard
        title="Weight Table"
        description="CORE rules dominate the match score; SUPPORTING rules refine ranking."
        meta={
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {rows.length} rules · v{activeRuleVersion?.version}
          </span>
        }
        actions={
          <span className="rounded-full bg-secondary-container/30 px-2.5 py-1 font-label-sm font-medium text-on-secondary-container">
            Active rule version: {activeRuleVersion?.version}
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thBase()}>Disease</th>
                <th className={thBase()}>Symptom</th>
                <th className={thBase()}>Importance</th>
                <th className={thBase("text-right")}>Weight</th>
                <th className={thBase("text-right")}>Contribution</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const maxW = 30;
                return (
                  <tr
                    key={`${r.diseaseName}-${r.symptomName}`}
                    className={cn(
                      "border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low",
                      i % 2 === 1 && "bg-surface-container/30",
                    )}
                  >
                    <td className={tdBase("font-headline-sm text-on-surface")}>
                      {r.diseaseName}
                    </td>
                    <td className={tdBase()}>{r.symptomName}</td>
                    <td className={tdBase()}>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-label-sm font-medium",
                          r.importance === "CORE"
                            ? "bg-secondary-container/30 text-on-secondary-container"
                            : "bg-surface-container text-on-surface-variant",
                        )}
                      >
                        {r.importance}
                      </span>
                    </td>
                    <td className={tdBase("text-right font-code-metric font-bold text-primary")}>
                      {r.weight}
                    </td>
                    <td className={tdBase("text-right")}>
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-container-high">
                          <div
                            className="h-1.5 rounded-full bg-secondary"
                            style={{ width: `${(r.weight / maxW) * 100}%` }}
                          />
                        </div>
                        <span className="w-9 font-code-metric text-on-surface-variant">
                          {Math.round((r.weight / maxW) * 100)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-outline-variant bg-surface-container-low px-5 py-3 font-body-sm text-on-surface-variant">
          Rule weights are demo parameters defined for this side project —
          not clinical guidance.
        </div>
      </AdminDataCard>
    </div>
  );
}