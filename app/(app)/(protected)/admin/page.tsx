import Link from "next/link";
import {
  ArrowRight,
  Activity,
  BarChart3,
  BrainCircuit,
  FlaskConical,
  Pill,
  ScrollText,
  Settings2,
  ShieldAlert,
  Stethoscope,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { AdminDataCard, thBase, tdBase } from "@/components/admin/admin-data-card";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import {
  getAllDiseases,
  getAllGuidance,
  getAllRedFlags,
  getAllRuleVersions,
  getAllSymptoms,
  getAllSurveys,
  getAllUsers,
  getAllPatients,
  getAllConsultations,
  getAllAuditLogs,
  getProviderNames,
  getEvaluationSnapshot,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Overview — PHC DSS",
};

const SEVERITY_PILL: Record<string, string> = {
  CRITICAL: "bg-error-container/50 text-on-error-container",
  HIGH: "bg-error-container/30 text-on-error-container",
  MODERATE: "bg-tertiary-fixed text-on-tertiary-container",
  LOW: "bg-secondary-container/30 text-on-secondary-container",
};

const ACTION_LABEL: Record<string, string> = {
  URGENT_REFERRAL: "Urgent referral",
  ADVISE: "Advise",
  MONITOR: "Monitor",
};

const GUIDANCE_LABEL: Record<string, string> = {
  MEDICATION: "Medication",
  FOLLOW_UP: "Follow up",
  ADVICE: "Advice",
  HYDRATION: "Hydration",
  SYMPTOM_MANAGEMENT: "Symptom management",
};

function actionLabel(action: string) {
  if (action === "CONSULTATION_CREATED") return "Consultation created";
  if (action === "DIAGNOSIS_GENERATED") return "Diagnosis generated";
  if (action === "DIAGNOSIS_FINALIZED") return "Diagnosis finalized";
  if (action === "PATIENT_CREATED") return "Patient created";
  if (action === "AUTH_LOGIN") return "User login";
  if (action === "AUTH_LOGOUT") return "User logout";
  if (action === "EVALUATION_RUN") return "Evaluation run";
  if (action === "RULE_UPDATED") return "Rule updated";
  if (action === "USER_CREATED") return "User created";
  return action.replace(/_/g, " ").toLowerCase();
}

export default async function AdminPage() {
  const [
    users,
    patients,
    consultations,
    diseases,
    symptoms,
    ruleVersions,
    guidance,
    redFlags,
    auditLogs,
    providerNames,
    evaluation,
    surveys,
  ] = await Promise.all([
    getAllUsers(),
    getAllPatients(),
    getAllConsultations(),
    getAllDiseases(),
    getAllSymptoms(),
    getAllRuleVersions(),
    getAllGuidance(),
    getAllRedFlags(),
    getAllAuditLogs(),
    getProviderNames(),
    getEvaluationSnapshot(),
    getAllSurveys(),
  ]);

  const staff = users.filter((u) => u.isActive);
  const byRole = users.reduce<Record<string, number>>((m, u) => {
    m[u.role] = (m[u.role] ?? 0) + 1;
    return m;
  }, {});
  const totalRules = diseases.reduce((n, d) => n + d.rules.length, 0);
  const activeVersion = ruleVersions.find((v) => v.isActive);
  const guidanceByType = guidance.reduce<Record<string, number>>((m, g) => {
    m[g.guidanceType] = (m[g.guidanceType] ?? 0) + 1;
    return m;
  }, {});
  const recentAudit = auditLogs.slice(0, 8).map((a) => ({
    ...a,
    providerName: providerNames[a.userId] ?? "Unknown",
  }));

  const evalStats = evaluation.stats;
  const hasBenchmark = evalStats.total > 0;

  const MODULES = [
    {
      href: "/admin/users",
      title: "Users & Roles",
      icon: Users,
      count: users.length,
      tint: "bg-secondary-container/40 text-secondary",
      sub: `${byRole["DOCTOR"] ?? 0} clinicians`,
    },
    {
      href: "/admin/diseases",
      title: "Disease Library",
      icon: Stethoscope,
      count: diseases.length,
      tint: "bg-primary-container/20 text-primary",
      sub: `${totalRules} weighted rules`,
    },
    {
      href: "/admin/symptoms",
      title: "Symptom Catalog",
      icon: Activity,
      count: symptoms.length,
      tint: "bg-tertiary-fixed text-on-tertiary-container",
      sub: `${new Set(symptoms.map((s) => s.category)).size} categories`,
    },
    {
      href: "/admin/rules",
      title: "Diagnostic Rules",
      icon: ScrollText,
      count: ruleVersions.length,
      tint: "bg-surface-container-high text-on-surface-variant",
      sub: activeVersion ? `Version ${activeVersion.version}` : "No active version",
    },
    {
      href: "/admin/treatments",
      title: "Management Guidance",
      icon: Pill,
      count: guidance.length,
      tint: "bg-secondary-container/40 text-secondary",
      sub: `${Object.keys(guidanceByType).length} guidance types`,
    },
    {
      href: "/admin/survey",
      title: "Survey Report",
      icon: BarChart3,
      count: surveys.length,
      tint: "bg-tertiary-fixed text-on-tertiary-container",
      sub: `${surveys.length} usability response${surveys.length === 1 ? "" : "s"}`,
    },
  ];

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title="Administration"
        description="Govern users, knowledge base content and the deterministic diagnostic rule set."
      />

      {/* System stats strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active staff", value: staff.length, sub: `${byRole["ADMIN"] ?? 0} admin · ${byRole["DOCTOR"] ?? 0} doctors` },
          { label: "Patients on record", value: patients.length, sub: "Registered profiles" },
          { label: "Diagnostic sessions", value: consultations.length, sub: "All-time consultations" },
          { label: "Benchmark accuracy", value: hasBenchmark ? `${Math.round(evalStats.dssAccuracy)}%` : "—", sub: hasBenchmark ? `vs ${Math.round(evalStats.manualAccuracy)}% manual · top-3 ${Math.round(evalStats.top3Ratio)}%` : "Run evaluation first" },
        ].map((c) => (
          <div key={c.label} className="flex flex-col gap-1 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
            <span className="font-headline-lg text-primary">{c.value}</span>
            <span className="font-label-sm font-semibold text-on-surface">{c.label}</span>
            <span className="font-label-sm text-on-surface-variant">{c.sub}</span>
          </div>
        ))}
      </div>

      {/* Module grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {MODULES.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="group flex flex-col justify-between gap-8 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div className={cn("rounded-lg p-2.5", m.tint)}>
                <m.icon className="h-5 w-5" />
              </div>
              <span className="font-display-lg text-on-surface">{m.count}</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-headline-md text-on-surface">{m.title}</p>
                <p className="font-body-sm text-on-surface-variant">{m.sub}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        ))}

        <div className="flex flex-col justify-between gap-8 rounded-xl bg-primary-container p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="rounded-lg bg-primary p-2.5 text-on-primary shadow-[0_0_10px_rgba(220,38,38,0.35)]">
              <Settings2 className="h-5 w-5" />
            </div>
            <span className="font-display-lg text-on-primary-container">{totalRules}</span>
          </div>
          <div>
            <p className="font-headline-md text-on-primary-container">Active Weights</p>
            <p className="font-body-sm text-on-primary-container">
              Deterministic rule weights deployed across {diseases.length}{" "}
              conditions · v{activeVersion?.version ?? "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Knowledge base composition */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AdminDataCard
          title="Knowledge Base Composition"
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
                  <th className={thBase()}>Severity</th>
                  <th className={thBase("text-center")}>Rules</th>
                  <th className={thBase("text-center")}>Guidance</th>
                </tr>
              </thead>
              <tbody>
                {diseases.map((d) => (
                  <tr key={d.id} className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low">
                    <td className={tdBase("font-medium text-on-surface")}>
                      <div className="flex flex-col">
                        <span className="font-headline-sm text-on-surface">{d.name}</span>
                        <span className="font-body-sm text-on-surface-variant">{d.category}</span>
                      </div>
                    </td>
                    <td className={tdBase()}>
                      <span className={cn("rounded-full px-2.5 py-0.5 font-label-sm font-medium", SEVERITY_PILL[d.severity])}>
                        {d.severity.charAt(0) + d.severity.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className={cn(tdBase("text-center"), "font-code-metric text-on-surface")}>
                      {d.rules.length}
                    </td>
                    <td className={cn(tdBase("text-center"), "font-code-metric text-on-surface")}>
                      {guidance.filter((g) => g.diseaseId === d.id).length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminDataCard>

        {/* Red flag safety net */}
        <AdminDataCard
          title="Red Flag Safety Net"
          meta={
            <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
              {redFlags.length} active flags
            </span>
          }
        >
          <div className="flex flex-col divide-y divide-outline-variant/60">
            {redFlags.length === 0 ? (
              <p className="p-5 font-body-sm text-on-surface-variant">No active red flags.</p>
            ) : (
              redFlags.map((rf) => (
                <div key={rf.id} className="flex items-start gap-3 p-4">
                  <div className="rounded-lg bg-surface-container p-2">
                    <ShieldAlert className="h-4 w-4 text-error" />
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-headline-sm text-on-surface">{rf.name}</span>
                      <span className={cn("rounded-full px-2 py-0.5 font-label-sm font-medium", SEVERITY_PILL[rf.severity])}>
                        {rf.severity.charAt(0) + rf.severity.slice(1).toLowerCase()}
                      </span>
                      <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
                        {ACTION_LABEL[rf.action] ?? rf.action}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <p className="font-body-sm text-on-surface-variant">{rf.description}</p>
                      {rf.conditionType === "SYMPTOM" || rf.conditionType === "PROFILE" ? (
                        <p className="font-label-sm text-on-surface-variant">
                          Triggered by:{" "}
                          {rf.symptomIds.map((id) => symptoms.find((s) => s.id === id)?.name ?? id).join(", ") || "—"}
                          {rf.showIfAbsentSymptomId ? `; absent: ${symptoms.find((s) => s.id === rf.showIfAbsentSymptomId)?.name ?? rf.showIfAbsentSymptomId}` : ""}
                        </p>
                      ) : rf.vitalsCheck ? (
                        <p className="font-label-sm text-on-surface-variant">
                          Vitals check: {rf.vitalsCheck.param} {rf.vitalsCheck.operator} {rf.vitalsCheck.value}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </AdminDataCard>
      </div>

      {/* Rule version + evaluation + guidance coverage */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <AdminDataCard title="Active Rule Version">
          <div className="flex flex-col gap-3 p-5">
            {activeVersion ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-primary p-2 text-on-primary">
                    <BrainCircuit className="h-5 w-5" />
                  </span>
                  <span className="font-headline-md text-on-surface">Version {activeVersion.version}</span>
                  <span className="rounded-full bg-secondary-container/40 px-2 py-0.5 font-label-sm text-on-secondary-container">
                    Active
                  </span>
                </div>
                <p className="font-body-sm text-on-surface-variant">{activeVersion.description}</p>
                <p className="font-label-sm text-on-surface-variant">
                  Published {formatDateTime(activeVersion.createdAt)}
                </p>
              </>
            ) : (
              <p className="font-body-sm text-on-surface-variant">No rule version is currently active.</p>
            )}
          </div>
        </AdminDataCard>

        <AdminDataCard
          title="Benchmark Snapshot"
          meta={<FlaskConical className="h-4 w-4 text-secondary" />}
        >
          <div className="flex flex-col gap-4 p-5">
            {!hasBenchmark ? (
              <p className="font-body-sm text-on-surface-variant">
                No evaluation cases seeded yet. Add benchmark cases to measure DSS accuracy.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "DSS top-1", value: `${Math.round(evalStats.dssAccuracy)}%` },
                    { label: "Manual baseline", value: `${Math.round(evalStats.manualAccuracy)}%` },
                    { label: "Delta", value: `${evalStats.deltaPp >= 0 ? "+" : "−"}${Math.round(evalStats.deltaPp)} pp` },
                    { label: "Top-3 coverage", value: `${Math.round(evalStats.top3Ratio)}%` },
                  ].map((c) => (
                    <div key={c.label} className="rounded-lg bg-surface-container-low p-3">
                      <span className="font-headline-md font-bold text-primary">{c.value}</span>
                      <span className="block font-label-sm text-on-surface-variant">{c.label}</span>
                    </div>
                  ))}
                </div>
                <p className="font-label-sm text-on-surface-variant">
                  Real scores computed by running the DSS engine on {evalStats.total} benchmark case(s) —
                  deterministic per rule version, no generated telemetry.
                </p>
              </>
            )}
          </div>
        </AdminDataCard>

        <AdminDataCard
          title="Guidance by Type"
          meta={<Pill className="h-4 w-4 text-secondary" />}
        >
          <div className="flex flex-col gap-3 p-5">
            {Object.entries(Object.fromEntries(GUIDANCE_LABEL_DEFS.map((t) => [t, guidanceByType[t] ?? 0])))
              .filter(([, count]) => count > 0)
              .map(([type, count]) => {
                const total = guidance.length || 1;
                return (
                  <div key={type} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-body-sm">
                      <span className="text-on-surface">{GUIDANCE_LABEL[type] ?? type}</span>
                      <span className="font-code-metric text-on-surface-variant">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                      <div
                        className="h-full rounded-full bg-secondary"
                        style={{ width: `${(count / total) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            <p className="font-label-sm text-on-surface-variant">
              {guidance.filter((g) => g.requiresReferral).length} require(s) referral across the library.
            </p>
          </div>
        </AdminDataCard>
      </div>

      {/* Recent audit activity */}
      <AdminDataCard
        title="Recent Audit Activity"
        description="Latest administrative and clinical events logged across the facility."
        meta={
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {auditLogs.length} entries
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
              {recentAudit.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-5 font-body-sm text-on-surface-variant">
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                recentAudit.map((a) => (
                  <tr key={a.id} className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low">
                    <td className={tdBase("font-medium text-on-surface")}>
                      <span className="flex items-center gap-2">
                        <ScrollText className="h-4 w-4 shrink-0 text-secondary" />
                        {actionLabel(a.action)}
                      </span>
                    </td>
                    <td className={tdBase()}>{a.providerName}</td>
                    <td className={tdBase()}>
                      <span className="rounded bg-surface-container px-1.5 py-0.5 font-code-metric text-on-surface-variant">
                        {a.resourceType ?? "System"}
                      </span>{" "}
                      <span className="font-code-metric">{a.resourceId}</span>
                    </td>
                    <td className={tdBase("text-right whitespace-nowrap")}>
                      {formatDateTime(a.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminDataCard>
    </div>
  );
}

const GUIDANCE_LABEL_DEFS = [
  "MEDICATION",
  "FOLLOW_UP",
  "ADVICE",
  "HYDRATION",
  "SYMPTOM_MANAGEMENT",
] as const;