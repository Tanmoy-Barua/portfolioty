import { NextResponse } from "next/server";
import { cmsPassword, createSession, passwordsMatch, SESSION_COOKIE, sessionCookieOptions } from "@/lib/cms-auth";
import { limited } from "@/lib/http-guard";

export async function POST(request: Request) {
  const gate = limited(request, "login", 8, 15 * 60 * 1000);
  if (!gate.ok) {
    return NextResponse.json({ error: "Too many sign-in attempts. Wait and try again." }, {
      status: 429,
      headers: { "Retry-After": String(gate.retry) }
    });
  }
  if (!cmsPassword()) {
    return NextResponse.json({ error: "Set CMS_PASSWORD before signing in." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length > 200 || !(await passwordsMatch(password))) {
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSession(), sessionCookieOptions());
  return response;
}
