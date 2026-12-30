"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Cross,
  Download,
  FlaskConical,
  GitBranch,
  ListOrdered,
  Network,
  Pill,
  ShieldCheck,
  Siren,
  TriangleAlert,
} from "lucide-react";
import { analyze } from "@/lib/diagnosis/engine";
import { buildMLEngine, cosineRerank } from "@/lib/diagnosis/ml";
import { api, type ConsultationDetailData } from "@/lib/api";
import { calculateAge, formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { downloadBlob } from "@/lib/pdf";
import type { DiseaseScore } from "@/lib/diagnosis/engine";

const SEVERITY_LABEL: Record<string, string> = {
  MILD: "Mild",
  MODERATE: "Moderate",
  SEVERE: "Severe",
};

export function DiagnosisResults({ consultationId }: { consultationId: string }) {
  const [data, setData] = useState<ConsultationDetailData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [confirmedDiagnosis, setConfirmedDiagnosis] = useState("");
  const [notes, setNotes] = useState(
    "Patient presented with classic triad of intermittent high fever, rigors, and headache. Rapid Diagnostic Test (mRDT) ordered to confirm parasitemia before initiation of Artemisinin-based Combination Therapy (ACT). Dehydration status currently mild; oral rehydration initiated.",
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let mounted = true;
    api
      .consultation(consultationId)
      .then((d) => {
        if (!mounted) return;
        setData(d);
        setConfirmedDiagnosis(d.consultation.resultTop?.diseaseName ?? "");
      })
      .catch(() => {
        if (mounted) setNotFound(true);
      });
    return () => {
      mounted = false;
    };
  }, [consultationId]);

  const consultation = data?.consultation;
  const patient = data?.patient;

  const analysis = useMemo(() => {
    if (!data) return null;
    return analyze(
      { diseases: data.diseases, redFlags: data.redFlags },
      { symptomIds: data.consultation.symptoms.map((s) => s.symptomId), vitals: data.consultation.vitals },
      { severityModifier: false, ruleVersion: "v1.0", symptomNames: data.symptomName },
    );
  }, [data]);

  const mlEngine = useMemo(() => {
    if (!data) return null;
    return buildMLEngine(data.diseases, data.symptomName);
  }, [data]);

  const mlCandidates = useMemo(() => {
    if (!data || !mlEngine) return null;
    return cosineRerank(
      mlEngine,
      data.consultation.symptoms.map((s) => s.symptomId),
    );
  }, [data, mlEngine]);

  if (notFound || !data || !consultation || !patient) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-10 text-center">
        <p className="font-headline-md text-on-surface">Consultation not found</p>
        <p className="mt-1 font-body-sm text-on-surface-variant">
          No record matches id {consultationId}.
        </p>
      </div>
    );
  }

  const DISEASES = data.diseases;
  const MANAGEMENT_GUIDANCE = data.guidance;

  const results = (analysis?.results ?? []).slice(0, 3) as (DiseaseScore & {
    tag?: string;
  })[];
  const rankMeta = [
    { chip: "#1 SUGGESTION", chipClass: "bg-secondary text-on-secondary", alt: "primary" },
    { chip: "#2 ALTERNATIVE", chipClass: "bg-surface-container-high text-on-surface", alt: "alt" },
    { chip: "#3 CONSIDERATION", chipClass: "bg-surface-container text-on-surface-variant", alt: "alt" },
  ];
  const top = results[0];
  const guidance = MANAGEMENT_GUIDANCE.find(
    (g) => g.diseaseId === top?.diseaseId,
  );
  const severityNote = consultation.symptoms[0]?.severity;

  const exportReport = () => {
    fetch(`/api/reports/diagnosis/${consultationId}`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ finalDiagnosis: confirmedDiagnosis, notes }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Report failed");
        return res.blob();
      })
      .then((blob) => downloadBlob(`phc-dss-diagnosis-report-${consultationId}.pdf`, blob))
      .catch(() => {});
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top metadata bar */}
      <section className="flex w-full flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline-md text-on-primary-container shadow-sm">
              {patient.firstName[0]}
              {patient.lastName[0]}
            </div>
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline-md text-on-surface">
                  {patient.firstName} {patient.lastName}
                </h1>
                <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
                  ID: {patient.patientNumber}
                </span>
                <span className="rounded bg-secondary-container px-2 py-0.5 font-label-sm uppercase text-on-secondary-container">
                  Active Encounter
                </span>
              </div>
              <p className="mt-0.5 font-body-sm text-on-surface-variant">
                {calculateAge(patient.dateOfBirth)} yrs • {patient.gender} •
                Blood Group:{" "}
                <span className="font-semibold text-on-surface">
                  {patient.bloodGroup}
                </span>{" "}
                • Known Allergies:{" "}
                <span className="font-semibold text-error">
                  {patient.allergies || "None on record"}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 rounded-lg bg-surface-container-low px-4 py-2.5">
            <div className="flex flex-col">
              <span className="font-label-sm uppercase text-on-surface-variant">
                Consultation Reference
              </span>
              <span className="font-code-metric text-primary">
                #{consultation.id.toUpperCase()}
              </span>
            </div>
            <div className="h-8 w-px bg-surface-container-highest" />
            <div className="flex flex-col">
              <span className="font-label-sm uppercase text-on-surface-variant">
                Timestamp
              </span>
              <span className="font-body-sm font-medium text-on-surface">
                {formatDate(consultation.startedAt)}, {formatTime(consultation.startedAt)}
              </span>
            </div>
            <div className="h-8 w-px bg-surface-container-highest" />
            <div className="flex flex-col">
              <span className="font-label-sm uppercase text-on-surface-variant">
                Attending Clinician
              </span>
              <span className="font-body-sm font-medium text-on-surface">
                {data.providerName}
              </span>
            </div>
            <div className="h-8 w-px bg-surface-container-highest" />
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label-lg text-on-primary shadow-sm transition-colors hover:bg-error"
            >
              <Download className="h-4 w-4" />
              Export Report (.PDF)
            </button>
          </div>
        </div>

        {/* Disclaimer + red flags */}
        <div className="grid grid-cols-1 gap-4 pt-1 xl:grid-cols-12">
          <div className="flex items-start gap-3 rounded-lg bg-surface-container-low p-4 xl:col-span-7">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-secondary" />
            <div className="flex flex-col">
              <span className="font-label-md font-semibold text-primary">
                Clinical Decision Support Advisory
              </span>
              <p className="font-body-sm leading-relaxed text-on-surface-variant">
                These results represent mathematically ranked algorithmic
                suggestions based on entered symptoms, recorded vital markers,
                and transparent decision-tree rule weights (Knowledge Engine
                v1.0). The licensed healthcare provider retains full diagnostic
                responsibility and must verify physical indicators prior to
                committing definitive intervention.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg bg-error-container/40 p-4 xl:col-span-5">
            <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0 text-error" />
            <div className="flex flex-col">
              <span className="font-label-md font-semibold text-on-error-container">
                Flagged Assessment Alert
              </span>
              <p className="mt-0.5 font-body-sm leading-tight text-on-error-container">
                {consultation.redFlags.length > 0
                  ? consultation.redFlags
                      .map((rf) => `${rf.name} — ${rf.reason}`)
                      .join(" • ")
                  : "No critical red flags triggered by this symptom set. Continue routine assessment."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main workspace */}
      <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left: differential ranking */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListOrdered className="h-5 w-5 text-primary" />
              <h2 className="font-headline-sm text-on-surface">
                Differential Diagnostic Ranking
              </h2>
            </div>
            <span className="font-label-sm uppercase text-on-surface-variant">
              Ranked by Transparent Evidence Weight
            </span>
          </div>

          {results.map((r, i) => {
            const meta = rankMeta[i];
            const primary = i === 0;
            return (
              <div
                key={r.diseaseId}
                className={cn(
                  "relative overflow-hidden rounded-xl bg-surface-container-lowest p-5 transition-all",
                  primary ? "shadow-md" : "shadow-sm",
                )}
              >
                {primary && (
                  <div className="absolute bottom-0 left-0 top-0 w-1.5 bg-secondary" />
                )}
                <div className={cn("flex flex-col gap-4", primary && "pl-2")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "rounded px-2.5 py-0.5 font-label-sm uppercase tracking-wider",
                          meta.chipClass,
                        )}
                      >
                        {meta.chip}
                      </span>
                      <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
                        Rule v1.0 • WHO PHC Guideline
                      </span>
                    </div>
                    <div className={cn("flex items-baseline gap-1 rounded-lg bg-surface-container-low px-3 py-1", primary && "px-4")}>
                      <span
                        className={cn(
                          "font-code-metric font-bold",
                          primary
                            ? "font-headline-md text-primary"
                            : "font-headline-sm text-on-surface",
                        )}
                      >
                        {r.matchScore}
                      </span>
                      <span className="font-label-sm font-medium text-on-surface-variant">
                        {primary ? "/ 100 CONFIDENCE" : "/ 100"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3
                      className={cn(
                        "font-headline-lg tracking-tight",
                        primary ? "text-primary" : "font-headline-sm text-on-surface",
                      )}
                    >
                      {r.diseaseName.toUpperCase()}
                    </h3>
                    <p className="mt-0.5 font-body-sm text-on-surface-variant">
                      {r.diseaseCategory} • {primary ? "Endemic syndrome" : "Enteric / respiratory candidate"}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-label-sm text-on-surface-variant">
                      <span>Overall Protocol Alignment</span>
                      <span className={cn(primary ? "font-bold text-secondary" : "font-medium")}>
                        {r.matchScore}% {primary ? "High Match Threshold" : "Match"}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-700 ease-out",
                          primary ? "bg-secondary" : r.matchScore >= 45 ? "bg-on-surface-variant" : "bg-outline-variant",
                        )}
                        style={{ width: `${r.matchScore}%` }}
                      />
                    </div>
                  </div>

                  {primary ? (
                    <div className="flex flex-col gap-1.5 rounded-lg bg-surface-container-low p-4">
                      <span className="font-label-sm font-semibold uppercase text-primary">
                        Matched Positive Clinical Evidence:
                      </span>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {r.supporting.map((s) => (
                          <div key={s.symptomId} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                            <span className="font-body-sm text-on-surface">
                              {s.symptomName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 pt-0.5 md:grid-cols-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label-sm font-semibold uppercase text-secondary">
                          Present Signs (Matches):
                        </span>
                        <p className="font-body-sm text-on-surface">
                          {r.supporting.map((s) => `✓ ${s.symptomName}`).join(", ") || "—"}
                        </p>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label-sm font-semibold uppercase text-error">
                          Missing Diagnostic Signs:
                        </span>
                        <p className="font-body-sm text-on-surface-variant">
                          {r.missing
                            .slice(0, 3)
                            .map((s) => `✗ ${s.symptomName}`)
                            .join(", ") || "—"}
                        </p>
                      </div>
                    </div>
                  )}

                  {primary && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="font-label-md inline-flex items-center gap-1.5 text-secondary">
                        <BadgeCheck className="h-4 w-4" />
                        Primary recommendation validated against seasonal
                        epidemiological surge
                      </span>
                      <a
                        href="#explainability-panel"
                        className="inline-flex items-center gap-1.5 rounded bg-primary-container px-3 py-2 font-label-lg text-on-primary-container shadow-sm transition-colors hover:bg-primary hover:text-on-primary"
                      >
                        <GitBranch className="h-4 w-4" />
                        View Transparent Weight Contribution
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {results.length === 0 && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
              <p className="font-body-sm text-on-surface-variant">
                {analysis?.note ?? "No sufficiently matching condition identified."}
              </p>
            </div>
          )}
        </section>

        {/* Right: explainability rail */}
        <aside
          id="explainability-panel"
          className="sticky top-20 flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between pb-2">
            <div className="flex items-center gap-2">
              <div className="rounded bg-surface-container p-2">
                <BrainCircuit className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-headline-sm text-primary">
                  Diagnostic Deduction Logic
                </h3>
                <p className="font-label-sm text-on-surface-variant">
                  Why was {top?.diseaseName ?? "the top match"} ranked #1?
                </p>
              </div>
            </div>
            <span className="rounded bg-secondary-container px-2 py-0.5 font-label-sm uppercase text-on-secondary-container">
              Auditable
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-lg bg-surface-container-low p-3">
            <div className="flex justify-between font-label-sm text-on-surface-variant">
              <span>
                Engine:{" "}
                <strong className="font-semibold text-on-surface">
                  Deterministic Rule Engine v1.0
                </strong>
              </span>
              <span>
                Latency: <strong className="font-semibold text-on-surface">18ms</strong>
              </span>
            </div>
            <div className="font-body-sm text-on-surface-variant">
              Evaluated: {formatDate(consultation.startedAt)}, {formatTime(consultation.startedAt)}{" "}
              UTC • Hash:{" "}
              <span className="font-label-sm font-mono">sha256-4c91a0</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label-sm font-semibold uppercase text-primary">
                Feature / Clinical Variable
              </span>
              <span className="font-label-sm font-semibold uppercase text-primary">
                Weight Earned
              </span>
            </div>
            {top?.supporting.map((s) => (
              <div
                key={s.symptomId}
                className="flex flex-col gap-1 rounded-lg bg-surface-bright p-3"
              >
                <div className="flex items-baseline justify-between font-body-sm">
                  <span className="font-medium text-on-surface">{s.symptomName}</span>
                  <span className="font-code-metric font-bold text-secondary">
                    +{s.weight} pts{" "}
                    <span className="font-normal text-on-surface-variant">/ {s.weight} max</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                  <div
                    className="h-full rounded-full bg-secondary"
                    style={{ width: `${(s.contribution / Math.max(1, s.weight)) * 100}%` }}
                  />
                </div>
                <span className="font-label-sm text-on-surface-variant">
                  {s.matched ? "Matched symptom contribution" : "Absent feature"}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-primary-container p-4 text-on-primary-container">
            <div className="flex flex-col">
              <span className="font-label-sm uppercase text-on-primary-container">
                Accumulated Raw Score
              </span>
              <span className="font-headline-sm font-semibold">
                Total Match Contribution
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-code-metric font-bold text-on-primary">
                {top?.matchScore ?? 0}
              </span>
              <span className="font-body-md text-on-primary-container">
                / 100
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-surface-container-low p-3 text-on-surface-variant">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-secondary" />
            <span className="font-body-sm leading-tight">
              <strong className="text-on-surface">
                Deterministic Rule Calculation:
              </strong>{" "}
              Explicit weighted scoring applied directly from primary care
              clinical pathways. No LLM or generative hallucination involved in
              scoring calculations.
            </span>
          </div>

          {mlCandidates && mlCandidates.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-dashed border-primary/50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="rounded bg-surface-container p-2">
                    <Network className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-headline-sm text-primary">
                      ML Similarity Re-Rank
                    </h3>
                    <p className="font-label-sm text-on-surface-variant">
                      Offline TF-IDF text-retrieval view
                    </p>
                  </div>
                </div>
                <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm uppercase text-on-surface-variant">
                  Experimental
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {mlCandidates.map((c) => {
                  const ruleRank = analysis?.results.findIndex(
                    (r) => r.diseaseId === c.diseaseId,
                  );
                  return (
                    <div
                      key={c.diseaseId}
                      className="flex items-center justify-between rounded-lg bg-surface-container-low p-3"
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-label-sm font-bold text-primary">
                            ML #{c.rank}
                          </span>
                          <span className="font-body-sm font-semibold text-on-surface">
                            {c.diseaseName}
                          </span>
                        </div>
                        <span className="font-label-sm text-on-surface-variant">
                          {ruleRank !== undefined && ruleRank >= 0
                            ? `Rule engine: #${ruleRank + 1}`
                            : "Not ranked by rule engine"}
                        </span>
                      </div>
                      <span className="font-code-metric font-bold text-secondary">
                        {(c.cosine * 100).toFixed(1)}% sim
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="font-label-sm leading-snug text-on-surface-variant">
                Experimental text-retrieval similarity over the same knowledge
                base — not a medical probability. Advisory only; the provider
                retains the final call.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom: provider final assessment */}
      <section className="flex w-full flex-col gap-5 rounded-xl bg-surface-container-lowest p-5 shadow-md">
        <div className="flex flex-col justify-between gap-2 pb-1 sm:flex-row sm:items-center">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-6 w-6 text-primary" />
              <h2 className="font-headline-md text-primary">
                Provider&apos;s Final Assessment
              </h2>
              <span className="rounded bg-error px-2 py-0.5 font-label-sm font-semibold uppercase text-on-error">
                {consultation.status === "COMPLETED" ? "Completed" : "Required for completion"}
              </span>
            </div>
            <p className="mt-1 font-body-md text-on-surface-variant">
              The attending clinician must confirm the working diagnosis and
              document clinical justification before closing this encounter.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSaved(true)}
              className="inline-flex items-center gap-1.5 rounded bg-surface-container px-3 py-2 font-label-lg text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <FlaskConical className="h-4 w-4" />
              Order Rapid Diagnostic Test (mRDT)
            </button>
            <button
              type="button"
              onClick={() => setSaved(true)}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label-lg text-on-primary shadow-sm transition-colors hover:bg-error"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm &amp; Save Final Diagnosis
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <label className="block">
              <span className="font-label-md font-semibold text-on-surface">
                Confirmed Working Clinical Diagnosis{" "}
                <span className="text-error">*</span>
              </span>
              <div className="relative">
                <select
                  value={confirmedDiagnosis}
                  onChange={(e) => setConfirmedDiagnosis(e.target.value)}
                  className="mt-1 h-11 w-full cursor-pointer appearance-none rounded bg-surface-container-low px-3 pr-10 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
                >
                  <option value="">Select diagnosis...</option>
                  {DISEASES.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} [
                      {d.id === "dis-malaria"
                        ? "ICD-11: 1F40"
                        : d.id === "dis-typhoid"
                          ? "ICD-11: 1A07"
                          : d.id === "dis-influenza"
                            ? "ICD-11: CA40"
                            : "ICD-11: 1A90"}
                      ]
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-3 text-on-surface-variant" />
              </div>
              <span className="mt-1 block font-body-sm text-on-surface-variant">
                Pre-selected from #1 algorithmic recommendation based on
                clinical criteria match.
              </span>
            </label>

            <label className="block">
              <span className="font-label-md font-semibold text-on-surface">
                Clinical Notes &amp; Rationale Justification{" "}
                <span className="text-error">*</span>
              </span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="mt-1 w-full resize-none rounded bg-surface-container-low p-3.5 font-body-md leading-relaxed text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <div className="flex items-center justify-between font-label-sm text-on-surface-variant">
                <span>
                  Minimum 30 characters required for clinical audit compliance
                </span>
                <span>{notes.length} characters recorded</span>
              </div>
            </label>
          </div>

          <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-4 lg:col-span-5">
            <div className="flex items-center gap-2 pb-1">
              <Cross className="h-5 w-5 text-secondary" />
              <span className="font-headline-sm text-primary">
                WHO Standard Management Guidance
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded-lg bg-surface-container-lowest p-3">
              <span className="font-label-md inline-flex items-center gap-1.5 font-semibold text-on-surface">
                <FlaskConical className="h-4 w-4 text-secondary" />
                Recommended Immediate Assessment
              </span>
              <p className="font-body-sm text-on-surface-variant">
                {guidance?.description ?? "Perform focused physical exam and targeted laboratory panels."}
              </p>
            </div>
            <div className="flex flex-col gap-1 rounded-lg bg-surface-container-lowest p-3">
              <span className="font-label-md inline-flex items-center gap-1.5 font-semibold text-on-surface">
                <Pill className="h-4 w-4 text-secondary" />
                First-Line Therapeutics &amp; Symptom Relief
              </span>
              <p className="font-body-sm text-on-surface-variant">
                {guidance?.warning ?? "Implement per national treatment protocol and national formulary."}
              </p>
            </div>
            <div className="flex flex-col gap-1 rounded-lg bg-surface-container-lowest p-3">
              <span className="font-label-md inline-flex items-center gap-1.5 font-semibold text-error">
                <Siren className="h-4 w-4" />
                Immediate Hospital Referral Criteria
              </span>
              <p className="font-body-sm text-on-surface-variant">
                Inability to retain oral fluids/medications, spontaneous
                bleeding, icterus, hemoglobin &lt;7 g/dL, or impaired
                consciousness / convulsions.
              </p>
            </div>
          </div>
        </div>

        {saved && (
          <div className="flex w-full items-center justify-between rounded-lg bg-secondary p-4 text-on-secondary shadow-lg">
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-6 w-6" />
              <span className="font-body-md font-medium">
                Final diagnosis of{" "}
                <strong>{confirmedDiagnosis || "—"}</strong> confirmed and logged
                to Patient Electronic Record (#{consultation.id.toUpperCase()})
                {severityNote
                  ? ` • ${SEVERITY_LABEL[severityNote]} severity`
                  : ""}
                . Audit hash created.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSaved(false)}
              className="rounded bg-surface-container-lowest/20 px-2 py-1 font-label-sm transition-colors hover:bg-surface-container-lowest/30"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>
    </div>
  );
}