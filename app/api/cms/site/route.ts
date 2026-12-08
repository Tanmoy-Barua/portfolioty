import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/cms-auth";
import { saveSite } from "@/lib/cms-store";
import { getSite } from "@/lib/site";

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
  try {
    const result = await saveSite(await request.json());
    return NextResponse.json({ ok: true, published: result.published });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
