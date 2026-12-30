"use client";

import { useEffect, useState } from "react";
import { BarChart3, Download, Loader2, MessageSquareQuote } from "lucide-react";
import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/pdf";
import type { LikertValue, UsabilitySurvey } from "@/types";
import { cn } from "@/lib/utils";

const QUESTIONS: { key: keyof Omit<UsabilitySurvey, "id" | "comment" | "submittedAt">; label: string }[] = [
  { key: "easeOfUse", label: "Ease of use" },
  { key: "navigation", label: "Navigation" },
  { key: "clarityOfResults", label: "Clarity of results" },
  { key: "speed", label: "Speed" },
  { key: "confidence", label: "Confidence" },
  { key: "overallSatisfaction", label: "Overall satisfaction" },
];

const COLOR: Record<number, string> = {
  1: "bg-error",
  2: "bg-error-container",
  3: "bg-tertiary-fixed",
  4: "bg-secondary",
  5: "bg-primary",
};

export function SurveyReport() {
  const [surveys, setSurveys] = useState<UsabilitySurvey[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  const exportPdf = () => {
    setExporting(true);
    setExportError(false);
    fetch("/api/reports/survey", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Export failed");
        return res.blob();
      })
      .then((blob) => downloadBlob("phc-dss-usability-survey-report.pdf", blob))
      .catch(() => setExportError(true))
      .finally(() => setExporting(false));
  };

  useEffect(() => {
    let mounted = true;
    api
      .surveys()
      .then((data) => {
        if (mounted) setSurveys(data.surveys);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 font-body-sm text-on-surface-variant">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading results...
      </div>
    );
  }

  if (surveys.length === 0) {
    return (
      <p className="font-body-sm text-on-surface-variant">
        No survey responses recorded yet. Responses appear here as staff submit the usability
        questionnaire.
      </p>
    );
  }

  const n = surveys.length;
  const avg = (key: keyof UsabilitySurvey) =>
    (surveys.reduce((sum, s) => sum + (s[key] as number), 0) / n).toFixed(1);

  const overall =
    surveys.reduce(
      (sum, s) =>
        sum +
        (s.easeOfUse +
          s.navigation +
          s.clarityOfResults +
          s.speed +
          s.confidence +
          s.overallSatisfaction) /
          6,
      0,
    ) / n;
  const overallPct = ((overall / 5) * 100).toFixed(0);

  const distribution = (key: keyof UsabilitySurvey) => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const s of surveys) counts[s[key] as number] = (counts[s[key] as number] ?? 0) + 1;
    return counts;
  };

  const positiveShare = (
    (surveys.filter((s) => s.overallSatisfaction >= 4).length / n) * 100
  ).toFixed(0);

  const RECENT = [...surveys].sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
  const withComments = RECENT.filter((s) => s.comment);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h2 className="font-headline-md text-on-surface">Survey Report</h2>
          <span className="rounded-full bg-primary-container px-2.5 py-1 font-label-sm font-semibold text-on-primary-container">
            {n} responses
          </span>
        </div>
        <span className="font-label-sm text-on-surface-variant">
          {RECENT[0] && `Latest: ${new Date(RECENT[0].submittedAt).toLocaleDateString()}`}
        </span>
        <button
          type="button"
          onClick={exportPdf}
          disabled={exporting}
          className="flex items-center gap-2 self-start rounded-full border border-outline bg-surface-container-low px-3.5 py-2 font-label-md font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary disabled:opacity-60 sm:self-auto"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {exporting ? "Preparing…" : "Export report (.PDF)"}
        </button>
      </div>

      {exportError ? (
        <p className="rounded-lg bg-error-container/40 px-3 py-2 font-body-sm text-on-error-container">
          Export failed. Please try again.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between gap-2 rounded-xl bg-primary-container p-4 shadow-sm">
          <span className="font-label-sm uppercase tracking-wider text-on-primary-container">
            Overall average
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-lg text-on-primary">{overall.toFixed(2)}</span>
            <span className="font-body-sm text-on-primary-container">/ 5 ({overallPct}%)</span>
          </div>
        </div>
        {[
          { label: "Avg overall satisfaction", value: avg("overallSatisfaction") },
          { label: "Avg clarity of results", value: avg("clarityOfResults") },
          { label: "Avg confidence", value: avg("confidence") },
        ].map((m) => (
          <div
            key={m.label}
            className="flex flex-col gap-1 rounded-xl bg-surface-container-lowest p-4 shadow-sm"
          >
            <span className="font-headline-lg text-primary">
              {m.value}
              <span className="font-body-md text-on-surface-variant"> / 5</span>
            </span>
            <span className="font-label-sm text-on-surface-variant">{m.label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
        <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
          Average per question
        </span>
        <div className="flex flex-col gap-2.5">
          {QUESTIONS.map((q) => (
            <div key={q.key} className="flex items-center gap-3">
              <span className="w-44 shrink-0 font-body-sm text-on-surface">{q.label}</span>
              <div className="hidden h-3 items-end gap-0.5 sm:flex">
                {[1, 2, 3, 4, 5].map((v) => {
                  const count = distribution(q.key as keyof UsabilitySurvey)[v] ?? 0;
                  const pct = (count / n) * 100;
                  return (
                    <div key={v} className="relative h-7 w-2.5" title={`${v} points: ${count}`}>
                      <div className="absolute inset-x-0 bottom-0 h-full rounded-sm bg-surface-container-high" />
                      <div
                        className={cn("absolute inset-x-0 bottom-0 rounded-sm", COLOR[v])}
                        style={{ height: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(Number(avg(q.key as keyof UsabilitySurvey)) / 5) * 100}%` }}
                />
              </div>
              <span className="w-10 text-right font-label-sm text-on-surface-variant">
                {avg(q.key as keyof UsabilitySurvey)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 pt-1 font-label-sm text-on-surface-variant">
          <span>
            <strong className="text-on-surface">{positiveShare}%</strong> rated overall satisfaction
            4+
          </span>
          <span className="hidden items-center gap-1 sm:inline-flex">
            <span className="inline-block h-2 w-2 rounded-full bg-error" />1
            <span className="inline-block h-2 w-2 rounded-full bg-error-container" />2
            <span className="inline-block h-2 w-2 rounded-full bg-tertiary-fixed" />3
            <span className="inline-block h-2 w-2 rounded-full bg-secondary" />4
            <span className="inline-block h-2 w-2 rounded-full bg-primary" />5
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
          <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
            Individual responses
          </span>
          <div className="flex flex-col gap-2">
            {RECENT.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-2 rounded-lg border border-outline-variant/40 p-3"
              >
                <div className="flex items-center justify-between font-label-sm">
                  <span className="text-on-surface-variant">
                    {new Date(s.submittedAt).toLocaleDateString()} ·{" "}
                    {new Date(s.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <span className="flex items-center gap-1">
                    {QUESTIONS.map((q) => (
                      <span
                        key={q.key}
                        className={cn("h-2.5 w-2.5 rounded-sm", COLOR[s[q.key] as LikertValue])}
                        title={q.label}
                      />
                    ))}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-body-sm text-on-surface-variant">
                  {QUESTIONS.map((q) => (
                    <span key={q.key}>
                      {q.label}:{" "}
                      <strong className="text-on-surface">{s[q.key as keyof UsabilitySurvey]}</strong>
                    </span>
                  ))}
                </div>
                {s.comment ? (
                  <p className="border-t border-outline-variant/40 pt-2 font-body-sm text-on-surface">
                    &ldquo;{s.comment}&rdquo;
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-4 w-4 text-secondary" />
            <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
              Respondent comments ({withComments.length})
            </span>
          </div>
          {withComments.length === 0 ? (
            <p className="font-body-sm text-on-surface-variant">
              No written comments submitted yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {withComments.map((s) => (
                <blockquote
                  key={s.id}
                  className="rounded-lg bg-surface-container-low p-3 font-body-sm italic text-on-surface"
                >
                  &ldquo;{s.comment}&rdquo;
                  <footer className="mt-1 font-label-sm not-italic text-on-surface-variant">
                    {new Date(s.submittedAt).toLocaleDateString()} · satisfaction{" "}
                    {s.overallSatisfaction}/5
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}