import type { NextRequest } from "next/server";
import { buildUserManualPdf } from "@/lib/user-manual-pdf";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"]);
  if (!auth.ok) return unauthorized();

  const pdf = buildUserManualPdf();
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="phc-dss-user-manual.pdf"',
    },
  });
}