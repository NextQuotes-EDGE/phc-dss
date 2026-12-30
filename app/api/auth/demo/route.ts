import { NextResponse } from "next/server";
import { enableMockDatabase, getAllUsers, isMockDatabase, setLastLogin } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import type { SessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Signs into a seeded mock-data user backed by an in-memory SQLite database.
 * No database file or writable filesystem is needed, so visitors can explore
 * the hosted demo on https://phc-dss.vercel.app/.
 */
export async function POST(request: Request) {
  enableMockDatabase();

  const user = (await getAllUsers()).find((u) => u.email === "demo@phc.local" && u.isActive);
  if (!user) {
    return NextResponse.json({ error: "Demo account unavailable" }, { status: 500 });
  }

  await setLastLogin(user.id);

  const sessionUser: SessionUser = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    facilityId: user.facilityId,
  };

  const res = NextResponse.json({ user: sessionUser, mock: isMockDatabase() });
  setSessionCookie(res, user.id, { overHttps: request.url.startsWith("https://") });
  return res;
}
