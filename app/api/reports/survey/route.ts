import type { NextRequest } from "next/server";
import { getAllSurveys } from "@/lib/db";
import { buildSurveyReportPdf } from "@/lib/survey-report-pdf";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN"]);
  if (!auth.ok) return unauthorized();

  const pdf = buildSurveyReportPdf(await getAllSurveys());
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="phc-dss-usability-survey-report.pdf"',
    },
  });
}
