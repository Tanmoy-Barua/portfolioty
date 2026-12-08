import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "cms_session";
const TWO_WEEKS = 60 * 60 * 24 * 14;

export function cmsPassword() {
  return process.env.CMS_PASSWORD || "";
}

function secret() {
  return process.env.CMS_SECRET || cmsPassword();
}

function sign(exp: number) {
  return createHmac("sha256", secret()).update(String(exp)).digest("hex");
}

function same(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function passwordsMatch(input: string) {
  const expected = cmsPassword();
  if (!expected || !input) return false;
  return same(input, expected);
}

export function createSession() {
  const exp = Math.floor(Date.now() / 1000) + TWO_WEEKS;
  return `${exp}.${sign(exp)}`;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TWO_WEEKS
  };
}

export async function isAuthed() {
  if (!cmsPassword()) return false;
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value || "";
  const [exp, sig] = token.split(".");
  const expires = Number(exp);
  if (!exp || !sig || !Number.isFinite(expires) || expires < Date.now() / 1000) return false;
  return same(sig, sign(expires));
}
