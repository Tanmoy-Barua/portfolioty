import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/cms-auth";
import { saveAsset } from "@/lib/cms-store";
import { limited } from "@/lib/http-guard";
import { ContentError } from "@/lib/site";

export async function POST(request: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "Sign in to the CMS first." }, { status: 401 });
  const gate = limited(request, "upload", 20, 60 * 60 * 1000);
  if (!gate.ok) return NextResponse.json({ error: "Too many uploads. Wait and try again." }, { status: 429, headers: { "Retry-After": String(gate.retry) } });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 1_200_000) return NextResponse.json({ error: "Images need to be 1 MB or smaller on the free Firebase plan." }, { status: 413 });
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
    if (file.size > 1_000_000) return NextResponse.json({ error: "Images need to be 1 MB or smaller on the free Firebase plan." }, { status: 413 });
    const saved = await saveAsset(file.name, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ ok: true, path: saved.path, published: saved.published });
  } catch (error) {
    const message = error instanceof ContentError ? error.message : "Could not upload.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
