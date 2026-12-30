import { NextResponse } from "next/server";
import { getUserByResetToken, setPassword } from "@/lib/db";
import { hashPassword, isPasswordAccepted } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { token?: string; password?: string };
  const token = String(body.token ?? "").trim();
  const password = String(body.password ?? "");

  if (!token || !password) {
    return NextResponse.json({ error: "Missing reset details" }, { status: 400 });
  }

  if (!isPasswordAccepted(password)) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }

  const user = await getUserByResetToken(token);
  if (!user) {
    return NextResponse.json({ error: "This reset link is invalid or has already been used" }, { status: 400 });
  }

  if (!user.expiresAt || new Date(user.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "This reset link has expired. Request a new one." }, { status: 400 });
  }

  await setPassword(user.id, await hashPassword(password));
  return NextResponse.json({ ok: true, email: user.email });
}