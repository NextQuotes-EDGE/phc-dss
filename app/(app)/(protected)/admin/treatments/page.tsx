import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonVariants } from "@/components/ui/button";
import { AdminDataCard } from "@/components/admin/admin-data-card";
import { getAllDiseases, getAllGuidance } from "@/lib/db";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<string, string> = {
  MEDICATION: "Medication",
  FOLLOW_UP: "Follow up",
  ADVICE: "Advice",
  HYDRATION: "Hydration",
};

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Management Guidance — PHC DSS",
};

export default async function AdminTreatmentsPage() {
  const [diseases, guidance] = await Promise.all([getAllDiseases(), getAllGuidance()]);
  return (
    <div className="w-full">
      <PageHeader
        title="Management Guidance"
        description="Protocol-level treatment and follow-up instructions attached to each diagnosis."
      >
        <Link
          href="/admin/treatments"
          className={cn(buttonVariants({ variant: "default" }))}
        >
          <Plus className="h-4 w-4" /> Add guidance
        </Link>
      </PageHeader>

      <AdminDataCard
        title="Guidance Library"
        meta={
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {guidance.length} entries
          </span>
        }
      >
        <div className="flex flex-col divide-y divide-outline-variant/60">
          {guidance.map((g) => {
            const disease = diseases.find((d) => d.id === g.diseaseId);
            return (
              <div
                key={g.id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-container-low lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-label-sm font-medium",
                        g.guidanceType === "MEDICATION"
                          ? "bg-secondary-container/30 text-on-secondary-container"
                          : g.guidanceType === "ADVICE"
                            ? "bg-tertiary-fixed text-on-tertiary-container"
                            : g.guidanceType === "HYDRATION"
                              ? "bg-primary-container/20 text-primary"
                              : "bg-surface-container text-on-surface-variant",
                      )}
                    >
                      {TYPE_LABEL[g.guidanceType]}
                    </span>
                    <span className="font-headline-sm text-on-surface">
                      {g.title}
                    </span>
                    {g.requiresReferral ? (
                      <span className="rounded-full bg-error-container/40 px-2.5 py-0.5 font-label-sm font-medium text-on-error-container">
                        Requires referral
                      </span>
                    ) : null}
                  </div>
                  <p className="max-w-3xl font-body-sm text-on-surface-variant">
                    {g.description}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 lg:flex-col lg:items-end">
                  <span className="font-label-sm text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Disease:</span>{" "}
                    {disease?.name ?? g.diseaseId}
                  </span>
                  {g.warning ? (
                    <span className="font-label-sm text-error">{g.warning}</span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </AdminDataCard>
    </div>
  );
}