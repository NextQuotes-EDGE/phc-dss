"use client";

import { useState } from "react";
import { CheckCircle2, Info, Loader2, Send, Thermometer, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

type Scores = {
  easeOfUse: number;
  navigation: number;
  clarityOfResults: number;
  speed: number;
  confidence: number;
  overallSatisfaction: number;
};

const QUESTIONS: { key: keyof Scores; label: string }[] = [
  { key: "easeOfUse", label: "The system was easy to use" },
  { key: "navigation", label: "Navigation between screens was intuitive" },
  { key: "clarityOfResults", label: "The diagnosis results were clear and understandable" },
  { key: "speed", label: "The DSS responded quickly" },
  { key: "confidence", label: "I felt confident acting on the system's suggestions" },
  { key: "overallSatisfaction", label: "Overall satisfaction with the system" },
];

const ANCHORS: Record<number, string> = {
  1: "Strongly disagree",
  2: "Disagree",
  3: "Neutral",
  4: "Agree",
  5: "Strongly agree",
};

const EMPTY: Scores = {
  easeOfUse: 0,
  navigation: 0,
  clarityOfResults: 0,
  speed: 0,
  confidence: 0,
  overallSatisfaction: 0,
};

export function SurveyForm() {
  const [scores, setScores] = useState<Scores>(EMPTY);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const allRated = Object.values(scores).every((v) => v >= 1);
  const ratedCount = Object.values(scores).filter((v) => v >= 1).length;
  const total = Object.values(scores).reduce((sum, v) => sum + (v >= 1 ? v : 0), 0);
  const average = allRated ? total / QUESTIONS.length : ratedCount > 0 ? total / ratedCount : 0;

  function handleSubmit() {
    if (!allRated || saving) return;
    setSaving(true);
    setError("");
    api
      .submitSurvey({ ...scores, comment: comment.trim() || undefined })
      .then(() => setSubmitted(true))
      .catch(() => setError("Could not submit the survey. Try again."))
      .finally(() => setSaving(false));
  }

  function reset() {
    setScores(EMPTY);
    setComment("");
    setSubmitted(false);
    setError("");
  }

  if (submitted) {
    return (
      <div className="flex w-full flex-col items-start gap-4 rounded-xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-secondary" />
          <h1 className="font-headline-lg text-on-surface">Survey complete</h1>
        </div>
        <p className="max-w-2xl font-body-sm text-on-surface-variant">
          Thank you — your feedback has been recorded and now contributes to the
          usability report below. You may submit another response or return to
          the dashboard.
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-surface-container px-4 font-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
        >
          Submit another response
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h1 className="font-headline-lg text-on-surface">Usability Survey</h1>
        <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-on-surface-variant">
          {ratedCount}/{QUESTIONS.length} rated
        </span>
      </div>
      <p className="font-body-sm text-on-surface-variant">
        Rate your experience with the clinical decision support system. All
        questions use a 1–5 Likert scale where 1 = strongly disagree and 5 =
        strongly agree.
      </p>

      <div className="flex flex-col gap-5 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
        <div className="flex flex-col gap-4">
          {QUESTIONS.map((q) => (
            <div key={q.key} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-label-md text-on-surface">
                  {q.label} <span className="text-error">*</span>
                </span>
                <span className="font-label-sm text-on-surface-variant">
                  {scores[q.key] >= 1 ? ANCHORS[scores[q.key]] : "Not rated"}
                </span>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setScores((prev) => ({ ...prev, [q.key]: v }))}
                    aria-label={`${v} — ${ANCHORS[v].toLowerCase()}`}
                    className={cn(
                      "h-11 flex-1 rounded-lg border transition-colors font-label-sm",
                      scores[q.key] === v
                        ? v <= 2
                          ? "border-error bg-error text-on-error"
                          : v === 3
                            ? "border-tertiary bg-tertiary-fixed text-on-tertiary-container"
                            : "border-primary bg-primary text-on-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-4 py-3">
          <div className="flex items-center gap-2 font-label-sm text-on-surface-variant">
            <Thermometer className="h-4 w-4 text-secondary" />
            Overall average
          </div>
          <span className={cn("font-code-metric font-bold", allRated ? "text-primary" : "text-on-surface-variant")}>
            {allRated ? `${average.toFixed(1)} / 5` : "—"}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
            Comments (optional)
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Anything you'd like to share about the demo..."
            className="w-full resize-none rounded-lg bg-surface-container-low p-3 font-body-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
          />
        </div>

        {error && <p className="font-body-sm text-error">{error}</p>}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-on-surface-variant">
            <Info className="h-4 w-4" />
            <span className="font-label-sm">
              Responses are stored anonymously in this demo.
            </span>
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!allRated || saving}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-label-sm font-semibold text-on-primary shadow-sm transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Submit Survey
          </button>
        </div>
      </div>
    </div>
  );
}