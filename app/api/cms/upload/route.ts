import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/cms-auth";
import { saveAsset } from "@/lib/cms-store";

export async function POST(request: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "Sign in to the CMS first." }, { status: 401 });
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
    const saved = await saveAsset(file.name, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ ok: true, path: saved.path, published: saved.published });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not upload.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
