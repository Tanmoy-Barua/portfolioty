import { SITE_PATH, siteDb } from "@/lib/firebase";
import { parseSite, type Site } from "@/lib/site";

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
  await siteDb().doc(SITE_PATH).set(site);
  return { site, published: "firebase" as const };
}

export async function saveAsset(filename: string, bytes: Buffer) {
  const clean = filename.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "");
  const extension = clean.split(".").pop() || "";
  const contentType = TYPES[extension];
  if (!contentType) throw new Error("Upload a jpg, png, webp, or gif.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error("Images need to be 1 MB or smaller on the free Firebase plan.");
  const stored = `${Date.now()}-${clean}`;
  await siteDb().collection("media").doc(stored).set({ contentType, bytes });
  return { path: `/api/media/${stored}`, published: "firebase" as const };
}

export type { Site };
