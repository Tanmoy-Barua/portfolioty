import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/cms-auth";
import { saveSite } from "@/lib/cms-store";
import { limited } from "@/lib/http-guard";
import { ContentError, getSite } from "@/lib/site";

async function denied() {
  if (!(await isAuthed())) return NextResponse.json({ error: "Sign in to the CMS first." }, { status: 401 });
  return null;
}

export async function GET() {
  const block = await denied();
  if (block) return block;
  return NextResponse.json(await getSite());
}

export async function PUT(request: Request) {
  const block = await denied();
  if (block) return block;
  const gate = limited(request, "save", 30, 60 * 60 * 1000);
  if (!gate.ok) return NextResponse.json({ error: "Too many saves. Wait and try again." }, { status: 429, headers: { "Retry-After": String(gate.retry) } });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 200_000) return NextResponse.json({ error: "That content is too large." }, { status: 413 });
  try {
    const result = await saveSite(await request.json());
    return NextResponse.json({ ok: true, published: result.published });
  } catch (error) {
    const message = error instanceof ContentError ? error.message : "Could not save.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
