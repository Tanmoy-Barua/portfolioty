import { SITE_PATH, siteDb } from "@/lib/firebase";
import { ContentError, parseSite, type Site } from "@/lib/site";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif"
};

// Firestore documents max out at 1 MiB. Leave room for the field names.
const MAX_IMAGE_BYTES = 1_000_000;

export async function saveSite(input: unknown) {
  const site = parseSite(input);
  if (JSON.stringify(site).length > 900_000) throw new ContentError("That content is too large.");
  await siteDb().doc(SITE_PATH).set(site);
  return { site, published: "firebase" as const };
}

function sniffed(bytes: Buffer) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length > 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (bytes.length > 6 && (bytes.subarray(0, 6).toString("ascii") === "GIF87a" || bytes.subarray(0, 6).toString("ascii") === "GIF89a")) return "image/gif";
  return "";
}

export async function saveAsset(filename: string, bytes: Buffer) {
  const contentType = sniffed(bytes);
  const extension = Object.entries(TYPES).find(([, type]) => type === contentType)?.[0];
  if (!contentType || !extension) throw new ContentError("Upload a jpg, png, webp, or gif.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new ContentError("Images need to be 1 MB or smaller on the free Firebase plan.");
  const stem = filename.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "image";
  const stored = `${Date.now()}-${stem}.${extension === "jpeg" ? "jpg" : extension}`;
  await siteDb().collection("media").doc(stored).set({ contentType, bytes });
  return { path: `/api/media/${stored}`, published: "firebase" as const };
}

export type { Site };
