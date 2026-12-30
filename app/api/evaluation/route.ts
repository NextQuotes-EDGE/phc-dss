import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getEvaluationSnapshot } from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN", "DOCTOR", "NURSE"]);
  if (!auth.ok) return unauthorized();
  return NextResponse.json(await getEvaluationSnapshot());
}