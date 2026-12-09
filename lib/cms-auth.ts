import { cookies } from "next/headers";
import { SESSION_COOKIE, createSession, passwordsMatch, sessionCookieOptions, sessionValid } from "@/lib/session";

export { SESSION_COOKIE, createSession, passwordsMatch, sessionCookieOptions };

export function cmsPassword() {
  return process.env.CMS_PASSWORD || "";
}

export async function isAuthed() {
  if (!cmsPassword()) return false;
  const jar = await cookies();
  return sessionValid(jar.get(SESSION_COOKIE)?.value || "");
}
