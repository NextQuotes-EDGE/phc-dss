import { NextResponse } from "next/server";
import { getAllUsers, getPasswordHash, setLastLogin } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { setSessionCookie } from "@/lib/auth";
import type { SessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const DEMO_PASSWORD = "demo-pass";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = String(body.email ?? "").toLowerCase().trim();
  const password = String(body.password ?? "");

  if (!email || !password) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const user = (await getAllUsers()).find((u) => u.email.toLowerCase() === email && u.isActive);
  if (!user) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const stored = await getPasswordHash(user.id);
  const passwordOk = stored
    ? await verifyPassword(password, stored)
    : password === DEMO_PASSWORD;

  if (!passwordOk) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  await setLastLogin(user.id);

  const sessionUser: SessionUser = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    facilityId: user.facilityId,
  };

  const res = NextResponse.json({ user: sessionUser });
  setSessionCookie(res, user.id, { overHttps: request.url.startsWith("https://") });
  return res;
}