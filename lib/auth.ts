import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getUserById } from "@/lib/db";
import type { SessionUser } from "@/lib/session";

export const SESSION_COOKIE = "phc-dss-session";
const MAX_AGE = 60 * 60 * 24 * 7;

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

function toSessionUser(user: NonNullable<Awaited<ReturnType<typeof getUserById>>>): SessionUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    facilityId: user.facilityId,
  };
}

/** Server-side session from the httpOnly cookie. Returns null when absent or stale. */
export async function readSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value;
  if (!id) return null;
  const user = await getUserById(id);
  if (!user || !user.isActive) return null;
  return toSessionUser(user);
}

/** Resolve + validate the auth cookie for API route handlers. */
export async function requireRoles(req: NextRequest, roles: string[]) {
  const id = req.cookies.get(SESSION_COOKIE)?.value;
  if (!id) {
    return { ok: false as const, user: null as SessionUser | null };
  }
  const user = await getUserById(id);
  if (!user || !user.isActive || !roles.includes(user.role)) {
    return { ok: false as const, user: null as SessionUser | null };
  }
  return { ok: true as const, user: toSessionUser(user) };
}

export function setSessionCookie(res: NextResponse, userId: string, opts?: { overHttps?: boolean }) {
  res.cookies.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: opts?.overHttps ?? false,
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearSessionCookie(res: NextResponse, opts?: { overHttps?: boolean }) {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: opts?.overHttps ?? false,
    path: "/",
    maxAge: 0,
  });
}