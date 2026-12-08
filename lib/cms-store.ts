import { randomUUID } from "crypto";
import { SITE_PATH, assetBucket, siteDb } from "@/lib/firebase";
import { parseSite, type Site } from "@/lib/site";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif"
};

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
  if (bytes.length > 6 * 1024 * 1024) throw new Error("Images need to be 6 MB or smaller.");
  const stored = `${Date.now()}-${clean}`;
  const objectPath = `assets/${stored}`;
  const token = randomUUID();
  try {
    const bucket = assetBucket();
    await bucket.file(objectPath).save(bytes, {
      resumable: false,
      contentType,
      metadata: { metadata: { firebaseStorageDownloadTokens: token } }
    });
    const path = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectPath)}?alt=media&token=${token}`;
    return { path, published: "firebase" as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/billing|bucket|not found|404|accountDisabled/i.test(message)) {
      throw new Error("Firebase Storage is not ready. Link an open billing account to this Firebase project, then create the Storage bucket.");
    }
    throw error;
  }
}

export type { Site };
