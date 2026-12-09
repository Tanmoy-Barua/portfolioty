import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionValid } from "@/lib/session";

const PROTECTED = new Set(["/api/cms/site", "/api/cms/upload"]);

function policy(nonce: string, production: boolean) {
  const script = production
    ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
    : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`;
  const connect = production ? "connect-src 'self'" : "connect-src 'self' ws: wss:";
  const rules = [
    "default-src 'self'",
    script,
    "style-src 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    connect,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ];
  if (production) rules.push("upgrade-insecure-requests");
  return rules.join("; ");
}

function apply(response: NextResponse, csp: string, production: boolean, locked: boolean) {
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  if (production) response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  if (locked) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const production = process.env.NODE_ENV === "production";
  const nonce = btoa(crypto.randomUUID());
  const csp = policy(nonce, production);
  const locked = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/");

  if (PROTECTED.has(pathname)) {
    const token = request.cookies.get(SESSION_COOKIE)?.value || "";
    if (!(await sessionValid(token))) {
      const denied = NextResponse.json({ error: "Sign in to the CMS first." }, { status: 401 });
      apply(denied, csp, production, true);
      return denied;
    }
  }

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  apply(response, csp, production, locked);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"]
};
