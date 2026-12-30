import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAllPatients } from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();
  return NextResponse.json({ patients: await getAllPatients() });
}