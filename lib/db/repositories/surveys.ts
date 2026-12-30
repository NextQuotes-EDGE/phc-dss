import { query, execute } from "../connection";
import type { LikertValue, UsabilitySurvey } from "@/types";

interface SurveyRow {
  id: string;
  ease_of_use: LikertValue;
  navigation: LikertValue;
  clarity_of_results: LikertValue;
  speed: LikertValue;
  confidence: LikertValue;
  overall_satisfaction: LikertValue;
  comment: string | null;
  submitted_at: string;
}

function rowToSurvey(r: SurveyRow): UsabilitySurvey {
  return {
    id: r.id,
    easeOfUse: r.ease_of_use,
    navigation: r.navigation,
    clarityOfResults: r.clarity_of_results,
    speed: r.speed,
    confidence: r.confidence,
    overallSatisfaction: r.overall_satisfaction,
    comment: r.comment ?? undefined,
    submittedAt: r.submitted_at,
  };
}

export async function getAllSurveys() {
  const rows = await query<SurveyRow>(
    "SELECT * FROM usability_surveys ORDER BY submitted_at ASC",
  );
  return rows.map(rowToSurvey);
}

export async function nextSurveyId() {
  const rows = await query<{ id: string }>("SELECT id FROM usability_surveys");
  let max = 0;
  for (const r of rows) {
    const m = /^us-(\d+)$/.exec(r.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `us-${max + 1}`;
}

export async function createSurvey(data: {
  id: string;
  easeOfUse: LikertValue;
  navigation: LikertValue;
  clarityOfResults: LikertValue;
  speed: LikertValue;
  confidence: LikertValue;
  overallSatisfaction: LikertValue;
  comment?: string;
  submittedAt: string;
}) {
  await execute(
    "INSERT INTO usability_surveys (id, ease_of_use, navigation, clarity_of_results, speed, confidence, overall_satisfaction, comment, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      data.id,
      data.easeOfUse,
      data.navigation,
      data.clarityOfResults,
      data.speed,
      data.confidence,
      data.overallSatisfaction,
      data.comment ?? null,
      data.submittedAt,
    ],
  );
}