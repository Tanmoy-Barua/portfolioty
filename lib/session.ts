const TWO_WEEKS = 60 * 60 * 24 * 14;

export const SESSION_COOKIE = "cms_session";

export function cmsPassword() {
  return process.env.CMS_PASSWORD || "";
}

function secret() {
  return process.env.CMS_SECRET || cmsPassword();
}

function hex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function mac(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}

function same(a: string, b: string) {
  const length = Math.max(a.length, b.length);
  let diff = a.length === b.length ? 0 : 1;
  for (let i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function passwordsMatch(input: string) {
  const expected = cmsPassword();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)),
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(expected))
  ]);
  return Boolean(expected && input) && same(hex(left), hex(right));
}

export async function createSession() {
  const exp = Math.floor(Date.now() / 1000) + TWO_WEEKS;
  return `${exp}.${await mac(String(exp))}`;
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

export async function sessionValid(token: string) {
  if (!secret()) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expires = Number(exp);
  if (!/^\d+$/.test(exp) || !sig || !Number.isFinite(expires) || expires < Date.now() / 1000) return false;
  return same(sig, await mac(exp));
}
