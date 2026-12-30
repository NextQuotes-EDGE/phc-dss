import Link from "next/link";
import { ArrowRight, ClipboardList, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { AdminDataCard, thBase, tdBase } from "@/components/admin/admin-data-card";
import { getAllAuditLogs, getConsultationViews, getPatientNames, getProviderNames } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

function actionLabel(action: string) {
  if (action === "CONSULTATION_CREATED") return "Consultation created";
  if (action === "DIAGNOSIS_GENERATED") return "Diagnosis generated";
  if (action === "DIAGNOSIS_FINALIZED") return "Diagnosis finalized";
  if (action === "PATIENT_CREATED") return "Patient created";
  if (action === "RULE_UPDATED") return "Rule updated";
  return action.replace(/_/g, " ").toLowerCase();
}

export const metadata = {
  title: "History — PHC DSS",
};

export default async function HistoryPage() {
  const [patientName, auditLogs, viewRows, providerNamesById] = await Promise.all([
    getPatientNames(),
    getAllAuditLogs(),
    getConsultationViews(),
    getProviderNames(),
  ]);
  const recent = [...viewRows].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  );
  const providerName = (id: string) => providerNamesById[id] ?? "Unknown";

  return (
    <div className="w-full">
      <PageHeader
        title="History"
        description="Track patient engagement, diagnostic activity and full audit trail."
      />

      <div className="flex flex-col gap-5">
        <AdminDataCard
          title="Recent Consultations"
          description="Latest clinical sessions captured at this facility."
          meta={
            <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
              {recent.length} sessions
            </span>
          }
        >
          <div className="flex flex-col divide-y divide-outline-variant/60">
            {recent.slice(0, 5).map((c) => {
              const name = patientName[c.patientId];
              return (
                <Link
                  key={c.id}
                  href={`/diagnosis/${c.id}`}
                  className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-container-low"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 shrink-0 text-secondary" />
                      <span className="truncate font-headline-sm text-on-surface">
                        {name}
                      </span>
                      <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
                        {c.status === "COMPLETED"
                          ? "Completed"
                          : c.status === "REVIEW"
                            ? "Under review"
                            : "Draft"}
                      </span>
                    </span>
                    <span className="truncate font-body-sm text-on-surface-variant">
                      {c.symptomNames.join(", ") || "No symptoms recorded"} ·{" "}
                      {providerName(c.providerId)}
                    </span>
                  </div>
                  <span className="flex shrink-0 items-center gap-2 font-label-sm text-on-surface-variant">
                    {formatDateTime(c.startedAt)}
                    <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </AdminDataCard>

        <AdminDataCard
          title="Audit Trail"
          description="Immutable activity log recording sensitive clinical actions."
          meta={
            <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
              {auditLogs.length} events
            </span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thBase()}>Action</th>
                  <th className={thBase()}>Actor</th>
                  <th className={thBase()}>Resource</th>
                  <th className={thBase("text-right")}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low"
                  >
                    <td className={tdBase("font-medium text-on-surface")}>
                      <span className="flex items-center gap-2">
                        <ScrollText className="h-4 w-4 text-secondary" />
                        {actionLabel(log.action)}
                      </span>
                    </td>
                    <td className={tdBase()}>{providerName(log.userId)}</td>
                    <td className={tdBase()}>
                      <span className="rounded bg-surface-container px-1.5 py-0.5 font-code-metric text-on-surface-variant">
                        {log.resourceType ?? "System"}
                      </span>{" "}
                      <span className="font-code-metric">{log.resourceId}</span>
                    </td>
                    <td className={tdBase("text-right")}>
                      {formatDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminDataCard>
      </div>
    </div>
  );
}