import { NextResponse } from "next/server";
import { siteDb } from "@/lib/firebase";

const NAME = /^[a-z0-9][a-z0-9.-]*\.(jpe?g|png|webp|gif)$/;

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  if (!NAME.test(name)) return new NextResponse("Not found", { status: 404 });
  const snap = await siteDb().collection("media").doc(name).get();
  if (!snap.exists) return new NextResponse("Not found", { status: 404 });
  const data = snap.data() as { contentType?: unknown; bytes?: unknown } | undefined;
  const contentType = typeof data?.contentType === "string" ? data.contentType : "application/octet-stream";
  const bytes = data?.bytes;
  const body = Buffer.isBuffer(bytes) ? bytes : bytes instanceof Uint8Array ? Buffer.from(bytes) : null;
  if (!body) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
