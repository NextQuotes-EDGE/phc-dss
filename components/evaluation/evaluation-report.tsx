"use client";

import { Fragment, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  FileText,
  FlaskConical,
  FolderOpen,
  PieChart,
  Quote,
  Scale,
  ShieldCheck,
  Star,
  Table,
  Timer,
  TrendingUp,
  Virus,
  Zap,
} from "lucide-react";
import { api, type EvaluationData } from "@/lib/api";
import { formatMinutes } from "@/lib/format";
import { downloadBlob } from "@/lib/pdf";

function pct(v: number) {
  return `${v.toFixed(1)}%`;
}

function latencyLabel(sec: number) {
  if (sec >= 60) return formatMinutes(Math.round(sec));
  return `${sec.toFixed(1)}s`;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function csvCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCsv(data: EvaluationData) {
  const { cases, stats } = data;
  const lines: string[] = [
    "PHC DSS Demo Evaluation - Benchmark Case Data (sample dataset, not for clinical use)",
    `Benchmark set (N),${stats.total}`,
    `Manual accuracy (%),${stats.manualAccuracy.toFixed(1)}`,
    `DSS accuracy (%),${stats.dssAccuracy.toFixed(1)}`,
    `Delta (pp),${(stats.deltaPp >= 0 ? "+" : "") + stats.deltaPp.toFixed(1)}`,
    `Top-3 inclusion (%),${stats.top3Ratio.toFixed(1)}`,
    `Manual avg latency (s),${stats.manualAvgLatencySec.toFixed(1)}`,
    `DSS avg latency (s),${stats.dssAvgLatencySec.toFixed(1)}`,
    "",
    [
      "Case ID",
      "Patient Profile",
      "Symptoms",
      "Reference Diagnosis",
      "Manual Diagnosis",
      "Manual Elapsed (s)",
      "DSS Top-1",
      "DSS Score (%)",
      "DSS Hit",
      "DSS Differential",
    ]
      .map(csvCell)
      .join(","),
    ...cases.map((c) =>
      [
        c.id,
        c.patientProfile,
        c.symptomNames.join("; "),
        c.referenceDiagnosis,
        c.manualDiagnosis,
        c.manualSeconds != null ? c.manualSeconds : "",
        c.dssDiagnosis,
        c.dssScore,
        c.dssHit ? "YES" : "NO",
        c.dssTopSuggestions.map((s) => `${s.name} (${s.score}%)`).join("; "),
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  downloadFile("phc-dss-demo-cases.csv", lines.join("\n"), "text/csv;charset=utf-8");
}

function exportBib() {
  const bib = [
    "@misc{phcdss_demo,",
    "  title = {PHC DSS - Primary Healthcare Decision Support Demo},",
    "  howpublished = {\\url{https://nextquotesedge.vercel.app/}},",
    "  note = {Demo side project; sample dataset; not for clinical use}",
    "}",
    "",
  ].join("\n");
  downloadFile("phc-dss-demo.bib", bib, "text/plain;charset=utf-8");
}

function exportPdf() {
  fetch("/api/reports/evaluation", { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error("Report failed");
      return res.blob();
    })
    .then((blob) => downloadBlob("phc-dss-demo-evaluation.pdf", blob))
    .catch(() => {});
}

const EXPORT_ITEMS = [
  { label: "Raw Case Data (.CSV)", icon: Table, className: "text-secondary", run: exportCsv },
  { label: "Demo Evaluation Report (.PDF)", icon: FileText, className: "text-error", run: exportPdf },
  { label: "Demo Reference (.BIB)", icon: Quote, className: "text-on-surface-variant", run: exportBib },
];
  export function EvaluationReport() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [data, setData] = useState<EvaluationData | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    api.evaluation()
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="p-6 font-body-md text-on-surface-variant">
        Loading evaluation snapshot...
      </div>
    );
  }

  const { cases, stats } = data;
  const dss = stats.dssAccuracy;
  const manual = stats.manualAccuracy;
  const timeSavedPct =
    stats.manualAvgLatencySec > 0
      ? Math.max(0, (1 - stats.dssAvgLatencySec / stats.manualAvgLatencySec) * 100)
      : 0;

  const coverage = stats.byCondition.map((c) => ({
    name: c.name,
    pct: c.share,
    count: c.count,
    correct: c.correctDss,
    sens: c.sensitivity,
  }));
  const COVERAGE_COLORS = ["bg-secondary", "bg-primary-container", "bg-tertiary-container", "bg-outline"];
  const STROKES = ["#ef4444", "#dc2626", "#f87171", "#9ca3af"];

  const circumference = 2 * Math.PI * 38;
  const precalc = coverage.map((c) => (c.pct / 100) * circumference);
  const segments = precalc.map((dash, i) => ({
    dasharray: `${dash.toFixed(1)} ${circumference.toFixed(1)}`,
    offset: -precalc.slice(0, i).reduce((s, v) => s + v, 0),
    index: i,
  }));

  const manualAvg = stats.manualAvgLatencySec;
  const dssAvg = stats.dssAvgLatencySec;
  const scaleMax = Math.max(manualAvg, dssAvg, 240);
  const manualLeft = Math.min(96, (manualAvg / scaleMax) * 96);
  const dssLeft = Math.min(96, (dssAvg / scaleMax) * 96);

  return (
    <div className="flex flex-col gap-4">
      {/* Banner */}
      <section className="relative rounded-xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
          <div className="absolute -right-16 -top-16 h-80 w-80 rounded-full bg-secondary-container/20 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-64 w-64 rounded-full bg-primary-fixed/25 blur-2xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div className="max-w-3xl">
            <div className="flex items-center gap-1.5 font-label-sm uppercase tracking-wider text-secondary">
              <FlaskConical className="h-4 w-4" />
              Demo Side Project • System-Generated Report
            </div>
            <h1 className="font-display-lg tracking-tight text-primary">
              DSS Demo Evaluation &amp; Benchmark
            </h1>
            <p className="max-w-2xl font-body-md leading-relaxed text-on-surface-variant">
              Comparative benchmark of deterministic diagnostic rule
              performance against verified physician diagnoses across {stats.total} primary
              healthcare benchmark cases. All figures are computed live by the rule engine on
              sample data — not for clinical use.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-2 font-label-md text-on-surface">
              <Database className="h-4 w-4 text-secondary" />
              Benchmark set (N={stats.total} cases)
            </div>
            <div className="relative inline-block text-left">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-2 font-label-md text-on-primary-container shadow-sm transition-colors hover:bg-primary hover:text-on-primary"
              >
                <Download className="h-4 w-4" />
                Export Demo Report (CSV / PDF)
                <ChevronDown className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl bg-surface-container-lowest p-1 shadow-xl">
                  {EXPORT_ITEMS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        item.run(data);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-body-sm text-on-surface transition-colors hover:bg-surface-container"
                    >
                      <item.icon className={item.className} />
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
              Test Cases Evaluated
            </span>
            <span className="rounded-md bg-surface-container p-1.5 text-primary">
              <FolderOpen className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="font-display-lg tracking-tight text-primary">{stats.total}</span>
              <span className="font-label-lg text-on-surface-variant">cases</span>
            </div>
            <p className="mt-1 font-body-sm text-on-surface-variant">
              Benchmark PHC presentations across acute endemic profiles
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 pt-1 font-label-sm text-secondary">
            <Star className="h-4 w-4" />
            Independent Physician Consensus
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
              Correct DSS Predictions
            </span>
            <span className="rounded-md bg-secondary-container/40 p-1.5 text-secondary">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="font-display-lg tracking-tight text-primary">{stats.dssCorrect}</span>
              <span className="font-label-lg text-on-surface-variant">/ {stats.total} cases</span>
            </div>
            <p className="mt-1 font-body-sm text-on-surface-variant">
              Primary ranked condition match against gold standard
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 pt-1 font-label-sm text-on-surface-variant">
            <span className="h-2 w-2 rounded-full bg-secondary" />
            Top-3 Inclusions: {stats.top3Inclusions}/{stats.total} ({pct(stats.top3Ratio)})
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
              Diagnostic Accuracy
            </span>
            <span className="rounded-md bg-surface-container-high p-1.5 text-secondary">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="font-display-lg tracking-tight text-secondary">{pct(dss)}</span>
              <span className="rounded bg-secondary/10 px-1 py-0.5 font-label-sm font-semibold text-secondary">
                {stats.deltaPp >= 0 ? "+" : ""}{stats.deltaPp.toFixed(1)}pp
              </span>
            </div>
            <p className="mt-1 font-body-sm text-on-surface-variant">
              vs. manual CHW triaging at {pct(manual)} accuracy
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 pt-1 font-label-sm text-secondary">
            <Star className="h-4 w-4" />
            Automated concordance audit on seeded cases
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
              Avg Decision Latency
            </span>
            <span className="rounded-md bg-surface-container p-1.5 text-tertiary">
              <Timer className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="font-display-lg tracking-tight text-primary">{latencyLabel(dssAvg)}</span>
              <span className="font-label-lg text-on-surface-variant">per case</span>
            </div>
            <p className="mt-1 font-body-sm text-on-surface-variant">
              Compared to {latencyLabel(manualAvg)} manual chart reference
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 pt-1 font-label-sm text-secondary">
            <Zap className="h-4 w-4" />
            {pct(timeSavedPct)} Clinician Time Saved
          </div>
        </div>
      </section>

      {/* Bento grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Accuracy comparison */}
          <div className="flex flex-col gap-5 rounded-xl bg-surface-container-lowest p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-headline-md text-primary">
                  Diagnostic Accuracy Comparison
                </h2>
                <span className="font-body-sm text-on-surface-variant">
                  Deterministic ruleset vs unassisted front-line triaging on the benchmark set
                </span>
              </div>
              <span className="rounded-full bg-secondary-container/40 px-2.5 py-1 font-label-sm text-on-secondary-container">
                Delta: {stats.deltaPp >= 0 ? "+" : ""}{stats.deltaPp.toFixed(1)}pp
              </span>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between font-label-md">
                  <span className="flex items-center gap-1.5 text-on-surface-variant">
                    <span className="h-2.5 w-2.5 rounded-sm bg-outline" />
                    Manual Diagnosis Accuracy
                  </span>
                  <span className="font-code-metric text-on-surface">{pct(manual)}</span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-surface-container">
                  <div
                    className="h-full rounded-full bg-outline transition-all duration-700"
                    style={{ width: `${manual}%` }}
                  />
                </div>
                <div className="flex justify-between font-label-sm text-on-surface-variant">
                  <span>Reference concordance</span>
                  <span>{stats.manualCorrect} / {stats.total} cases</span>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between font-label-md">
                  <span className="flex items-center gap-1.5 font-semibold text-primary">
                    <span className="h-2.5 w-2.5 rounded-sm bg-secondary" />
                    PHC DSS Decision Support Accuracy
                  </span>
                  <span className="font-code-metric font-bold text-secondary">{pct(dss)}</span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-surface-container">
                  <div
                    className="h-full rounded-full bg-secondary transition-all duration-700"
                    style={{ width: `${dss}%` }}
                  />
                </div>
                <div className="flex justify-between font-label-sm text-secondary">
                  <span>Algorithmic primary rank concordance</span>
                  <span>{stats.dssCorrect} / {stats.total} cases</span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-container-low p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-secondary" />
                <div className="flex flex-col">
                  <span className="font-label-lg font-semibold text-primary">
                    {stats.deltaPp >= 0 ? "Improvement" : "Difference"} Delta: {stats.deltaPp >= 0 ? "+" : ""}{stats.deltaPp.toFixed(1)} Percentage Points
                  </span>
                  <span className="font-body-sm text-on-surface-variant">
                    Top-3 inclusion {pct(stats.top3Ratio)} across {stats.total} benchmark cases.
                  </span>
                </div>
              </div>
              <div className="hidden flex-col text-right sm:flex">
                <span className="font-label-sm uppercase text-on-surface-variant">
                  Rule Version
                </span>
                <span className="font-code-metric text-primary">v1.0</span>
              </div>
            </div>
          </div>

          {/* Time efficiency */}
          <div className="flex flex-col gap-5 rounded-xl bg-surface-container-lowest p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-headline-md text-primary">
                  Processing Time Efficiency
                </h2>
                <span className="font-body-sm text-on-surface-variant">
                  Elapsed time from case input to verified diagnostic ranking
                </span>
              </div>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm font-semibold text-primary">
                {pct(timeSavedPct)} Latency Reduction
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-lg bg-surface-container p-4">
                <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                  Manual Chart Synthesis
                </span>
                <div className="my-3">
                  <div className="font-display-lg tracking-tight text-primary">
                    {latencyLabel(manualAvg)}
                    <span className="ml-1 font-headline-sm font-normal text-on-surface-variant">
                      avg
                    </span>
                  </div>
                  <span className="font-body-sm text-on-surface-variant">
                    Mean elapsed across benchmarked manual cases
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-outline-variant">
                  <div className="h-full w-full bg-outline" />
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-lg bg-primary-container p-4 text-on-primary-container">
                <span className="font-label-sm uppercase tracking-wider text-on-primary-container">
                  PHC DSS Deterministic Rule
                </span>
                <div className="my-3">
                  <div className="font-display-lg tracking-tight text-on-primary-container">
                    {latencyLabel(dssAvg)}
                    <span className="ml-1 font-headline-sm font-normal text-on-primary-container">
                      avg
                    </span>
                  </div>
                  <span className="font-body-sm text-on-primary-container">
                    Sub-minute inference on seeded case profiles
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-on-primary-fixed-variant/10">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, (dssAvg / scaleMax) * 100)}%` }} />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1 rounded-lg bg-surface-container-low p-4">
              <div className="flex items-center justify-between font-label-sm text-on-surface-variant">
                <span>Workflow Progression Timeline (Normalized Consultation Window)</span>
                <span>Scale: 0s - {Math.round(scaleMax)}s</span>
              </div>
              <div className="relative flex h-8 w-full items-center">
                <div className="w-full h-2 rounded-full bg-surface-container" />
                <div className="absolute h-2 rounded-full bg-error opacity-80" style={{ left: 0, width: `${manualLeft}%` }} />
                <div className="absolute h-4 w-1 rounded-full bg-secondary" style={{ left: `${dssLeft}%` }} />
                <div className="absolute -top-1 font-label-sm font-bold text-secondary" style={{ left: `${Math.min(92, dssLeft + 1)}%` }}>
                  DSS: {latencyLabel(dssAvg)}
                </div>
                <div className="absolute -top-1 font-label-sm text-on-surface-variant" style={{ left: `${Math.min(82, manualLeft - 10)}%` }}>
                  Manual: {latencyLabel(manualAvg)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: coverage */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="flex h-full flex-col justify-between gap-5 rounded-xl bg-surface-container-lowest p-6 shadow-sm">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-md text-primary">
                  Condition Coverage &amp; Disease Distribution
                </h2>
                <PieChart className="text-secondary" />
              </div>
              <span className="font-body-sm text-on-surface-variant">
                Benchmark distribution across the covered disease spectrum
              </span>
            </div>
            <div className="flex flex-col items-center justify-center gap-5 py-1 sm:flex-row">
              <div className="relative h-40 w-40 shrink-0">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                  <circle className="text-surface-container" cx="50" cy="50" fill="none" r="38" stroke="currentColor" strokeWidth="12" />
                  {segments.map((s) => (
                    <circle
                      key={coverage[s.index].name}
                      cx="50"
                      cy="50"
                      fill="none"
                      r="38"
                      stroke={STROKES[s.index % STROKES.length]}
                      strokeDasharray={s.dasharray}
                      strokeDashoffset={s.offset}
                      strokeWidth="12"
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-headline-lg leading-tight text-primary">{stats.total}</span>
                  <span className="font-label-sm uppercase text-on-surface-variant">Vignettes</span>
                </div>
              </div>
              <div className="flex w-full max-w-xs flex-col gap-1.5">
                {coverage.map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between font-body-sm text-on-surface">
                    <span className="flex items-center gap-1.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${COVERAGE_COLORS[i % COVERAGE_COLORS.length]}`} />
                      {c.name} ({c.pct.toFixed(0)}%)
                    </span>
                    <span className={`font-code-metric font-semibold ${i % 4 === 0 ? "text-secondary" : i % 4 === 1 ? "text-primary" : i % 4 === 2 ? "text-tertiary" : "text-on-surface-variant"}`}>
                      {c.sens.toFixed(1)}% Sens.
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {coverage.map((c, i) => (
                <div
                  key={c.name}
                  className="flex flex-col gap-1 rounded-lg bg-surface-container-low p-3.5 transition-colors hover:bg-surface-container"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Virus className="text-secondary" />
                      <span className="font-headline-sm text-primary">{c.name}</span>
                    </span>
                    <span className="font-label-sm font-semibold text-secondary">
                      {c.correct} Correct
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-body-sm text-on-surface-variant">
                    <span>Cohort: {c.count} case{c.count === 1 ? "" : "s"}</span>
                    <span className="font-label-md font-bold text-primary">
                      {c.sens.toFixed(1)}% Sensitivity
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className={`h-full rounded-full ${COVERAGE_COLORS[i % COVERAGE_COLORS.length]}`}
                      style={{ width: `${c.sens}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-surface-container p-2.5 font-label-sm text-on-surface-variant">
              <ShieldCheck className="h-4 w-4 shrink-0 text-secondary" />
              Concordance against physician-labelled reference diagnoses
            </div>
          </div>
        </div>
      </div>

      {/* Benchmark cases */}
      <section className="flex flex-col gap-5 rounded-xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="font-headline-lg text-primary">
                Demo Benchmark Cases
              </h2>
              <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
                N={stats.total}
              </span>
            </div>
            <p className="font-body-sm text-on-surface-variant">
              Concordance audit comparing reference gold standard to manual
              provider triage and PHC DSS rule predictions.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg">
          <table className="w-full border-collapse text-left font-body-md">
            <thead>
              <tr className="bg-surface-container font-label-sm uppercase tracking-wider text-on-surface-variant">
                <th className="px-4 py-3">Case ID</th>
                <th className="px-4 py-3">Presenting Symptoms</th>
                <th className="px-4 py-3">Reference Standard</th>
                <th className="px-4 py-3">Manual Diagnosis</th>
                <th className="px-4 py-3">DSS Top Suggestion</th>
                <th className="px-4 py-3 text-center">DSS Hit</th>
                <th className="px-4 py-3 text-right">Case Analysis</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c, i) => {
                const open = expanded === c.id;
                return (
                  <Fragment key={c.id}>
                    <tr
                      className={`transition-colors hover:bg-surface-container-low ${i % 2 === 1 ? "bg-surface-container/20" : ""}`}
                    >
                      <td className="px-4 py-3 font-code-metric text-primary">
                        {c.id.toUpperCase()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-on-surface">
                          {c.symptomNames.join(", ")}
                        </span>
                        <span className="block font-body-sm text-on-surface-variant">
                          {c.patientProfile}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-secondary-container/40 px-2 py-0.5 font-label-sm font-semibold text-on-secondary-container">
                          {c.referenceDiagnosis}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-on-surface">{c.manualDiagnosis}</span>
                        <span className="block font-label-sm text-on-surface-variant">
                          Elapsed: {c.manualSeconds != null ? formatMinutes(c.manualSeconds) : "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-primary">{c.dssDiagnosis}</span>
                          <span className="rounded bg-surface-container px-1.5 py-0.5 font-code-metric text-secondary">
                            {c.dssScore}%
                          </span>
                        </div>
                        <span className="block font-label-sm text-on-surface-variant">
                          DSS: {latencyLabel(c.dssSeconds ?? 0)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label-sm font-bold ${
                            c.dssHit
                              ? "bg-secondary/10 text-secondary"
                              : "bg-error-container/40 text-on-error-container"
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {c.dssHit ? "Correct" : "Missed"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setExpanded(open ? null : c.id)}
                          className="inline-flex items-center gap-0.5 font-label-md text-secondary transition-colors hover:text-primary"
                        >
                          View Case
                          <ArrowRight className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`} />
                        </button>
                      </td>
                    </tr>
                    {open && (
                      <tr className="bg-surface-container-low">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="flex flex-col gap-1.5">
                            <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                              DSS differential ranking
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {c.dssTopSuggestions.map((s) => (
                                <span
                                  key={s.name}
                                  className={`rounded-full px-2.5 py-1 font-label-sm ${
                                    s.name === c.referenceDiagnosis
                                      ? "bg-secondary/10 font-semibold text-secondary"
                                      : "bg-surface-container text-on-surface-variant"
                                  }`}
                                >
                                  {s.name} · {s.score}%
                                </span>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col items-center justify-between gap-2 pt-1 font-label-sm text-on-surface-variant sm:flex-row">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-secondary" />
            Displaying all {stats.total} benchmark cases
          </div>
          <div className="flex items-center gap-1.5">
            Manual correct: {stats.manualCorrect} · DSS correct: {stats.dssCorrect}
          </div>
        </div>
      </section>

      {/* Methodology notice */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-xl bg-surface-container-low p-5 md:flex-row md:items-center">
        <div className="flex max-w-4xl items-start gap-4">
          <Scale className="mt-0.5 h-7 w-7 shrink-0 text-secondary" />
          <div className="flex flex-col gap-0.5">
            <span className="font-headline-sm text-primary">
              Methodology Notice
            </span>
            <p className="font-body-sm leading-relaxed text-on-surface-variant">
              Figures are computed live by the deterministic rule engine over the seeded
              benchmark cases. DSS match scores are rule-based confidence indicators, not
              calibrated medical probabilities. The licensed healthcare provider retains
              full diagnostic responsibility and must verify physical indicators before
              definitive intervention.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
            Engine:
          </span>
          <code className="rounded bg-surface-container px-1.5 py-0.5 font-code-metric text-primary">
            v1.0
          </code>
        </div>
      </section>
    </div>
  );
}