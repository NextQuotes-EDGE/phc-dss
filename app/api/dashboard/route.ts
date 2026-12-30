import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { Consultation } from "@/types";
import { getAllPatients, getAllUsers, getConsultationViews } from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

function buildActivitySeries(consultations: Consultation[]) {
  const MS_PER_DAY = 86_400_000;
  const now = Date.now();
  const buckets = Array.from({ length: 8 }, (_, i) => ({
    week: `W${i + 1}`,
    consultations: 0,
    patients: new Set<string>(),
  }));

  for (const c of consultations) {
    const age = now - new Date(c.startedAt).getTime();
    if (age < 0) continue;
    const weeksAgo = Math.floor(age / (7 * MS_PER_DAY));
    if (weeksAgo > 7) continue;
    const bucket = buckets[7 - weeksAgo];
    bucket.consultations += 1;
    bucket.patients.add(c.patientId);
  }

  return buckets.map((b) => ({
    week: b.week,
    consultations: b.consultations,
    patients: b.patients.size,
  }));
}

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"]);
  if (!auth.ok) return unauthorized();

  const all = await getConsultationViews();
  const consultations =
    auth.user.role === "HEALTH_WORKER"
      ? all.filter((c) => c.providerId === auth.user.id)
      : all;

  const visibleUserIds = new Set(consultations.map((c) => c.providerId));
  const allUsers = await getAllUsers();
  const users = auth.user.role === "HEALTH_WORKER"
    ? allUsers.filter((u) => visibleUserIds.has(u.id) || u.id === auth.user.id)
    : allUsers;

  const patients = await getAllPatients();

  return NextResponse.json({
    activitySeries: buildActivitySeries(consultations),
    consultations,
    users,
    patients: auth.user.role === "HEALTH_WORKER"
      ? patients.filter((p) => consultations.some((c) => c.patientId === p.id))
      : patients,
    scope:
      auth.user.role === "HEALTH_WORKER"
        ? { providerId: auth.user.id, restricted: true }
        : { restricted: false },
  });
}