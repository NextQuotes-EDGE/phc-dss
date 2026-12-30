import type { NextRequest } from "next/server";
import { getEvaluationSnapshot } from "@/lib/db";
import { buildEvaluationPdf } from "@/lib/evaluation-report-pdf";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN", "DOCTOR", "NURSE"]);
  if (!auth.ok) return unauthorized();

  const snapshot = await getEvaluationSnapshot();
  const pdf = buildEvaluationPdf(snapshot.stats);
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="phc-dss-demo-evaluation.pdf"',
    },
  });
}