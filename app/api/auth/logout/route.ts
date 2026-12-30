import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res, { overHttps: request.url.startsWith("https://") });
  return res;
}