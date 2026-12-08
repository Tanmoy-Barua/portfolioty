import { NextResponse } from "next/server";
import { cmsPassword, createSession, passwordsMatch, SESSION_COOKIE, sessionCookieOptions } from "@/lib/cms-auth";

export async function POST(request: Request) {
  if (!cmsPassword()) {
    return NextResponse.json({ error: "Set CMS_PASSWORD before signing in." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  if (!passwordsMatch(body?.password || "")) {
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, createSession(), sessionCookieOptions());
  return response;
}
