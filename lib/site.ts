import { readFile } from "fs/promises";
import path from "path";
import { SITE_PATH, siteDb } from "@/lib/firebase";

export type TitlePart = { text: string; em?: boolean; accent?: boolean };

export type Site = {
  title: string;
  description: string;
  accent: string;
  background: string;
  text: string;
  intensity: number;
  year: number;
  chapters: { name: string }[];
  nav: { href: string; label: string }[];
  hero: {
    scene: string;
    location: string;
    availability: string;
    first: string;
    last: string;
    tagline: string;
    portrait: { photo: string; cover: string; alt: string };
    hint: string;
    frame: string;
    talk: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
  roles: string[];
  manifesto: { label: string; words: { text: string; italic?: boolean; accent?: boolean }[] };
  stack: string[];
  work: { label: string; title: string; titleEm: string; hint: string };
  projects: {
    meta: string;
    title: TitlePart[];
    scale: "lg" | "md";
    summary: string;
    image: string;
    alt: string;
    position?: string;
    link?: { href: string; label: string };
  }[];
  cta: { meta: string; title: string; titleEm: string; href: string; label: string };
  reel: { label: string; title: string; titleEm: string };
  jobs: { years: string; yearsEm: string; role: string; place: string; summary: string }[];
  stats: { to: number; decimals: number; suffix: string; label: string }[];
  contact: {
    label: string;
    title: string;
    titleEm: string;
    email: string;
    links: { href: string; label: string }[];
    note: string;
    end: string;
  };
};

export const CONTENT_FILE = path.join(process.cwd(), "content", "site.json");

function text(value: unknown, label: string) {
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  return value;
}

function href(value: unknown, label: string) {
  const link = text(value, label).trim();
  if (!/^(https:\/\/|mailto:|#|\/)/.test(link)) throw new Error(`${label} must start with https://, mailto:, #, or /.`);
  return link;
}

function media(value: unknown, label: string) {
  const link = text(value, label).trim();
  if (!/^(\/|https:\/\/)/.test(link) || link.includes("..")) throw new Error(`${label} must be a site path or https URL.`);
  return link;
}

function fallback(value: unknown, fallbackText: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallbackText;
}

function words(value: unknown, label: string) {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`${label} needs at least one entry.`);
  return value.map((item, index) => {
    const word = text(item, `${label} ${index + 1}`).trim();
    if (!word) throw new Error(`${label} ${index + 1} is empty.`);
    return word;
  });
}

export function parseSite(input: unknown): Site {
  if (!input || typeof input !== "object") throw new Error("Content must be an object.");
  const raw = input as Record<string, unknown>;
  const hero = (raw.hero ?? {}) as Record<string, unknown>;
  const portrait = (hero.portrait ?? {}) as Record<string, unknown>;
  const manifesto = (raw.manifesto ?? {}) as Record<string, unknown>;
  const work = (raw.work ?? {}) as Record<string, unknown>;
  const cta = (raw.cta ?? {}) as Record<string, unknown>;
  const reel = (raw.reel ?? {}) as Record<string, unknown>;
  const contact = (raw.contact ?? {}) as Record<string, unknown>;

  const chapters = Array.isArray(raw.chapters) ? raw.chapters : [];
  if (chapters.length !== 5) throw new Error("Chapters must be exactly five names.");

  if (!Array.isArray(raw.nav) || raw.nav.length === 0) throw new Error("Navigation needs at least one link.");
  if (!Array.isArray(raw.projects)) throw new Error("Projects must be a list.");
  if (!Array.isArray(raw.jobs) || raw.jobs.length === 0) throw new Error("Experience needs at least one job.");
  if (!Array.isArray(raw.stats) || raw.stats.length === 0) throw new Error("Stats needs at least one number.");
  if (!Array.isArray(manifesto.words) || manifesto.words.length === 0) throw new Error("The story needs at least one word.");
  if (!Array.isArray(contact.links) || contact.links.length === 0) throw new Error("Contact needs at least one link.");

  const intensity = Number(raw.intensity);
  if (!Number.isFinite(intensity) || intensity < 0.4 || intensity > 1.6) throw new Error("Light intensity must be between 0.4 and 1.6.");

  return {
    title: text(raw.title, "Title").trim(),
    description: text(raw.description, "Description").trim(),
    accent: text(raw.accent, "Accent").trim(),
    background: text(raw.background, "Background").trim(),
    text: text(raw.text, "Text color").trim(),
    intensity,
    year: Number.isFinite(Number(raw.year)) ? Number(raw.year) : new Date().getFullYear(),
    chapters: chapters.map((chapter, index) => ({ name: text((chapter as { name?: unknown })?.name, `Chapter ${index + 1}`).trim() })),
    nav: raw.nav.map((item, index) => {
      const link = item as { href?: unknown; label?: unknown };
      return { href: href(link.href, `Nav link ${index + 1}`), label: text(link.label, `Nav label ${index + 1}`).trim() };
    }),
    hero: {
      scene: text(hero.scene, "Scene").trim(),
      location: text(hero.location, "Location").trim(),
      availability: text(hero.availability, "Availability").trim(),
      first: text(hero.first, "First name").trim(),
      last: text(hero.last, "Last name").trim(),
      tagline: text(hero.tagline, "Tagline").trim(),
      portrait: {
        photo: media(portrait.photo, "Portrait photo"),
        cover: media(portrait.cover, "Portrait cover"),
        alt: text(portrait.alt, "Portrait description").trim()
      },
      hint: text(hero.hint, "Portrait hint").trim(),
      frame: fallback(hero.frame, "Frame 001"),
      talk: fallback(hero.talk, "Let's Talk"),
      primaryLabel: fallback(hero.primaryLabel, "Get in touch"),
      primaryHref: hero.primaryHref ? href(hero.primaryHref, "Primary button link") : "#credits",
      secondaryLabel: fallback(hero.secondaryLabel, "Begin the story"),
      secondaryHref: hero.secondaryHref ? href(hero.secondaryHref, "Secondary button link") : "#story"
    },
    roles: words(raw.roles, "Role"),
    manifesto: {
      label: text(manifesto.label, "Story label").trim(),
      words: (manifesto.words as unknown[]).map((word, index) => {
        const item = (word ?? {}) as { text?: unknown; italic?: unknown; accent?: unknown };
        const value = text(item.text, `Story word ${index + 1}`);
        if (!value) throw new Error(`Story word ${index + 1} is empty.`);
        return { text: value, ...(item.italic ? { italic: true } : {}), ...(item.accent ? { accent: true } : {}) };
      })
    },
    stack: words(raw.stack, "Tech"),
    work: {
      label: text(work.label, "Work label").trim(),
      title: text(work.title, "Work title"),
      titleEm: text(work.titleEm, "Work emphasis").trim(),
      hint: text(work.hint, "Work hint").trim()
    },
    projects: raw.projects.map((project, index) => {
      const item = project as Record<string, unknown>;
      if (!Array.isArray(item.title) || item.title.length === 0) throw new Error(`Project ${index + 1} needs a title.`);
      const scale = item.scale === "md" ? "md" : "lg";
      const link = item.link as { href?: unknown; label?: unknown } | undefined;
      return {
        meta: text(item.meta, `Project ${index + 1} meta`).trim(),
        title: item.title.map((part, partIndex) => {
          const piece = (part ?? {}) as { text?: unknown; em?: unknown; accent?: unknown };
          return {
            text: text(piece.text, `Project ${index + 1} title ${partIndex + 1}`),
            ...(piece.em ? { em: true } : {}),
            ...(piece.accent ? { accent: true } : {})
          };
        }),
        scale,
        summary: text(item.summary, `Project ${index + 1} summary`).trim(),
        image: media(item.image, `Project ${index + 1} image`),
        alt: text(item.alt, `Project ${index + 1} image description`).trim(),
        ...(typeof item.position === "string" && item.position.trim() ? { position: item.position.trim() } : {}),
        ...(link && String(link.href || "").trim()
          ? { link: { href: href(link.href, `Project ${index + 1} link`), label: text(link.label, `Project ${index + 1} link label`).trim() } }
          : {})
      };
    }),
    cta: {
      meta: text(cta.meta, "Closing card label").trim(),
      title: text(cta.title, "Closing card title"),
      titleEm: text(cta.titleEm, "Closing card emphasis").trim(),
      href: href(cta.href, "Closing card link"),
      label: text(cta.label, "Closing card action").trim()
    },
    reel: {
      label: text(reel.label, "Experience label").trim(),
      title: text(reel.title, "Experience title"),
      titleEm: text(reel.titleEm, "Experience emphasis").trim()
    },
    jobs: raw.jobs.map((job, index) => {
      const item = job as Record<string, unknown>;
      return {
        years: text(item.years, `Job ${index + 1} year`).trim(),
        yearsEm: text(item.yearsEm, `Job ${index + 1} year ending`).trim(),
        role: text(item.role, `Job ${index + 1} role`).trim(),
        place: text(item.place, `Job ${index + 1} place`).trim(),
        summary: text(item.summary, `Job ${index + 1} summary`).trim()
      };
    }),
    stats: raw.stats.map((stat, index) => {
      const item = stat as Record<string, unknown>;
      const to = Number(item.to);
      const decimals = Number(item.decimals);
      if (!Number.isFinite(to)) throw new Error(`Stat ${index + 1} needs a number.`);
      return {
        to,
        decimals: Number.isFinite(decimals) ? decimals : 0,
        suffix: text(item.suffix ?? "", `Stat ${index + 1} suffix`),
        label: text(item.label, `Stat ${index + 1} label`).trim()
      };
    }),
    contact: {
      label: text(contact.label, "Contact label").trim(),
      title: text(contact.title, "Contact title"),
      titleEm: text(contact.titleEm, "Contact emphasis").trim(),
      email: text(contact.email, "Email").trim(),
      links: (contact.links as unknown[]).map((item, index) => {
        const link = item as { href?: unknown; label?: unknown };
        return { href: href(link.href, `Contact link ${index + 1}`), label: text(link.label, `Contact label ${index + 1}`).trim() };
      }),
      note: text(contact.note, "Footer note").trim(),
      end: text(contact.end, "Footer ending").trim()
    }
  };
}

export async function getSite(): Promise<Site> {
  const ref = siteDb().doc(SITE_PATH);
  const snap = await ref.get();
  if (snap.exists) return parseSite(snap.data());

  const raw = await readFile(CONTENT_FILE, "utf8");
  const site = parseSite(JSON.parse(raw));
  await ref.set(site);
  return site;
}
