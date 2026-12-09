import { NextResponse } from "next/server";
import { siteDb } from "@/lib/firebase";

const NAME = /^[a-z0-9][a-z0-9.-]{0,80}\.(jpe?g|png|webp|gif)$/;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  if (!NAME.test(name)) return new NextResponse("Not found", { status: 404 });
  const snap = await siteDb().collection("media").doc(name).get();
  if (!snap.exists) return new NextResponse("Not found", { status: 404 });
  const data = snap.data() as { contentType?: unknown; bytes?: unknown } | undefined;
  const contentType = typeof data?.contentType === "string" ? data.contentType : "";
  const bytes = data?.bytes;
  const body = Buffer.isBuffer(bytes) ? bytes : bytes instanceof Uint8Array ? Buffer.from(bytes) : null;
  if (!body || !TYPES.has(contentType)) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `inline; filename="${name}"`,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
