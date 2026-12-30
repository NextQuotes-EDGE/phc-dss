import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createSurvey, getAllSurveys, nextSurveyId } from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";
import type { LikertValue } from "@/types";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];
const REPORT_ROLES = ["ADMIN"];
const LIKERT = [1, 2, 3, 4, 5];

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, REPORT_ROLES);
  if (!auth.ok) return unauthorized();
  return NextResponse.json({ surveys: await getAllSurveys() });
}

export async function POST(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const body = (await request.json()) as {
    easeOfUse?: unknown;
    navigation?: unknown;
    clarityOfResults?: unknown;
    speed?: unknown;
    confidence?: unknown;
    overallSatisfaction?: unknown;
    comment?: string;
  };

  const scores: LikertValue[] = [
    body.easeOfUse,
    body.navigation,
    body.clarityOfResults,
    body.speed,
    body.confidence,
    body.overallSatisfaction,
  ] as LikertValue[];

  if (scores.some((s) => typeof s !== "number" || !LIKERT.includes(s as number))) {
    return NextResponse.json({ error: "All rating fields must be between 1 and 5" }, { status: 400 });
  }

  const comment = typeof body.comment === "string" ? body.comment.trim().slice(0, 500) : "";

  await createSurvey({
    id: await nextSurveyId(),
    easeOfUse: scores[0],
    navigation: scores[1],
    clarityOfResults: scores[2],
    speed: scores[3],
    confidence: scores[4],
    overallSatisfaction: scores[5],
    comment: comment || undefined,
    submittedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}