import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { parseSite, type Site } from "@/lib/site";

const REPO = process.env.GITHUB_REPO || "Tanmoy-Barua/portfolioty";
const BRANCH = process.env.GITHUB_BRANCH || "main";

function githubEnabled() {
  return Boolean(process.env.GITHUB_TOKEN);
}

async function github(pathname: string, init?: RequestInit) {
  const response = await fetch(`https://api.github.com/repos/${REPO}${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(init?.headers || {})
    }
  });
  return response;
}

async function writeLocal(relativePath: string, data: Buffer | string) {
  if (relativePath === "content/site.json") {
    await mkdir(path.join(process.cwd(), "content"), { recursive: true });
    await writeFile(path.join(process.cwd(), "content", "site.json"), data);
    return;
  }

  const assetPrefix = "public/assets/";
  if (relativePath.startsWith(assetPrefix)) {
    const filename = relativePath.slice(assetPrefix.length);
    if (!filename || filename.includes("/") || filename.includes("\\") || filename === "." || filename === "..") {
      throw new Error("Invalid asset path.");
    }
    await mkdir(path.join(process.cwd(), "public", "assets"), { recursive: true });
    await writeFile(path.join(process.cwd(), "public", "assets", filename), data);
    return;
  }

  throw new Error("The CMS can only write site content and uploaded assets.");
}

async function publishFile(relativePath: string, data: Buffer, message: string) {
  if (githubEnabled()) {
    const current = await github(`/contents/${relativePath}?ref=${encodeURIComponent(BRANCH)}`);
    const sha = current.ok ? ((await current.json()) as { sha?: string }).sha : undefined;
    const saved = await github(`/contents/${relativePath}`, {
      method: "PUT",
      body: JSON.stringify({
        message,
        content: data.toString("base64"),
        branch: BRANCH,
        ...(sha ? { sha } : {})
      })
    });
    if (!saved.ok) {
      const detail = await saved.text();
      throw new Error(`GitHub could not save ${relativePath}. ${detail.slice(0, 180)}`);
    }
    try {
      await writeLocal(relativePath, data);
    } catch {
      // Vercel’s filesystem is read-only. The GitHub commit is the saved copy.
    }
    return "github" as const;
  }

  if (process.env.VERCEL) {
    throw new Error("Add GITHUB_TOKEN in the Vercel project so the CMS can publish.");
  }

  await writeLocal(relativePath, data);
  return "file" as const;
}

export async function saveSite(input: unknown) {
  const site = parseSite(input);
  const published = await publishFile("content/site.json", Buffer.from(`${JSON.stringify(site, null, 2)}\n`), "Update portfolio content from the CMS");
  return { site, published };
}

export async function saveAsset(filename: string, bytes: Buffer) {
  const clean = filename.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "");
  if (!/\.(jpe?g|png|webp|gif)$/.test(clean)) throw new Error("Upload a jpg, png, webp, or gif.");
  if (bytes.length > 6 * 1024 * 1024) throw new Error("Images need to be 6 MB or smaller.");
  const stored = `${Date.now()}-${clean}`;
  const relativePath = path.posix.join("public", "assets", stored);
  const published = await publishFile(relativePath, bytes, `Add ${stored} from the CMS`);
  return { path: `/assets/${stored}`, published };
}

export type { Site };
