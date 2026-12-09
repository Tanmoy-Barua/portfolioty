"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Site, TitlePart } from "@/lib/site";

const SECTIONS = [
  ["site", "Site", "Title, colors, and the year"],
  ["hero", "Hero", "Name, portrait, and opening buttons"],
  ["story", "Story", "The manifesto, word by word"],
  ["stack", "Stack", "Technologies, menu, and chapters"],
  ["work", "Projects", "Selected work and the closing card"],
  ["reel", "Experience", "Jobs and the numbers beside them"],
  ["contact", "Contact", "Email, links, and the footer"]
] as const;

function move<T>(list: T[], index: number, direction: -1 | 1) {
  const next = index + direction;
  if (next < 0 || next >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

function blankProject() {
  return {
    meta: "New · Project",
    title: [{ text: "New " }, { text: "project", em: true, accent: true }],
    scale: "lg" as const,
    summary: "Describe what it does.",
    image: "/assets/sql-sanitizer.jpg",
    alt: "Project image"
  };
}

function projectTitle(parts: TitlePart[]) {
  return parts.map((part) => part.text).join("").trim();
}

function Glyph({ name }: { name: "edit" | "close" | "up" | "down" | "delete" | "check" }) {
  const paths = {
    edit: ["M12 20h9", "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"],
    close: ["M6 6l12 12", "M18 6 6 18"],
    up: ["M12 19V5", "m6 11 6-6 6 6"],
    down: ["M12 5v14", "m6 13 6 6 6-6"],
    delete: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 13h10l1-13", "M9 7V4h6v3"],
    check: ["m5 12 5 5L20 7"]
  }[name];
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

function IconButton({
  label,
  name,
  className,
  disabled,
  onClick
}: {
  label: string;
  name: "edit" | "close" | "up" | "down" | "delete" | "check";
  className?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`cms-icon${className ? ` ${className}` : ""}`} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Glyph name={name} />
    </button>
  );
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`cms-field${wide ? " wide" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function StringList({
  label,
  items,
  onChange,
  addLabel,
  placeholder
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  addLabel: string;
  placeholder: string;
}) {
  return (
    <div className="wide">
      <span className="cms-kicker">{label}</span>
      {items.map((item, index) => (
        <div className="cms-line" key={index} style={{ marginTop: 8 }}>
          <input
            value={item}
            placeholder={placeholder}
            onChange={(event) => {
              const next = items.slice();
              next[index] = event.target.value;
              onChange(next);
            }}
          />
          <IconButton label="Delete" name="delete" disabled={items.length === 1} onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))} />
        </div>
      ))}
      <div className="cms-actions" style={{ marginTop: 12 }}>
        <button type="button" onClick={() => onChange([...items, ""])}>{addLabel}</button>
      </div>
    </div>
  );
}

function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/cms/upload", { method: "POST", body });
    const data = (await response.json()) as { path?: string; error?: string };
    if (!response.ok || !data.path) {
      setError(data.error || "Upload failed.");
      return;
    }
    onChange(data.path);
  }

  return (
    <div className="wide">
      <Field label={label}>
        <input value={value} onChange={(event) => onChange(event.target.value)} />
      </Field>
      <div className="cms-actions" style={{ marginTop: 8 }}>
        {value ? <img className="cms-preview" src={value} alt="" /> : null}
        <label className="cms-link">
          Upload
          <input hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} />
        </label>
        {value ? <button type="button" className="danger" onClick={() => { setError(""); onChange(""); }}>Delete</button> : null}
      </div>
      {error ? <p className="cms-status error">{error}</p> : null}
    </div>
  );
}

function TitleEditor({ part, onChange, onRemove }: { part: TitlePart; onChange: (part: TitlePart) => void; onRemove: () => void }) {
  return (
    <div className="wide cms-grid">
      <Field label="Title part"><input value={part.text} onChange={(event) => onChange({ ...part, text: event.target.value })} /></Field>
      <div className="cms-actions">
        <label className="cms-field cms-check"><input type="checkbox" checked={Boolean(part.em)} onChange={(event) => onChange({ ...part, em: event.target.checked || undefined })} /><span>Italic</span></label>
        <label className="cms-field cms-check"><input type="checkbox" checked={Boolean(part.accent)} onChange={(event) => onChange({ ...part, accent: event.target.checked || undefined })} /><span>Accent</span></label>
        <IconButton label="Delete" name="delete" onClick={onRemove} />
      </div>
    </div>
  );
}

export function Editor({ initial }: { initial: Site }) {
  const router = useRouter();
  const [site, setSite] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<number | null>(0);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [section, setSection] = useState<(typeof SECTIONS)[number][0]>("site");
  const [menuOpen, setMenuOpen] = useState(false);
  const sideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (sideRef.current && event.target instanceof Node && !sideRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen]);

  function patch(recipe: (current: Site) => Site) {
    setSite(recipe);
  }

  async function publish() {
    setPending(true);
    setFailed(false);
    setMessage("");
    const response = await fetch("/api/cms/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...site,
        roles: site.roles.map((role) => role.trim()).filter(Boolean),
        stack: site.stack.map((item) => item.trim()).filter(Boolean)
      })
    });
    const data = (await response.json()) as { error?: string; published?: string };
    setPending(false);
    if (!response.ok) {
      setFailed(true);
      setMessage(data.error || "Could not publish.");
      return;
    }
    setMessage(data.published === "firebase"
      ? "Saved to Firebase. The live site is using this content now."
      : "Saved. The site is using this content now.");
    router.refresh();
  }

  async function logout() {
    await fetch("/api/cms/logout", { method: "POST" });
    router.refresh();
  }

  function addProject() {
    patch((current) => ({ ...current, projects: [...current.projects, blankProject()] }));
    setEditing(site.projects.length);
    setSection("work");
  }

  function deleteProject(index: number) {
    if (confirmDelete !== index) {
      setConfirmDelete(index);
      return;
    }
    patch((current) => ({ ...current, projects: current.projects.filter((_, item) => item !== index) }));
    setEditing(null);
    setConfirmDelete(null);
  }

  const currentSection = SECTIONS.find(([id]) => id === section) ?? SECTIONS[0];

  return (
    <main className="cms cms-app">
      <aside ref={sideRef} className={`cms-side${menuOpen ? " nav-open" : ""}`}>
        <div className="cms-brand">
          <img className="cms-logo" src="/assets/tb-logo.png" alt="" />
          <div>
            <strong>Portfolio</strong>
            <small>Content studio</small>
          </div>
        </div>
        <button
          type="button"
          className="cms-toggle"
          aria-expanded={menuOpen}
          aria-controls="cms-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="cms-toggle-bars" aria-hidden="true" />
        </button>
        <div id="cms-menu" className="cms-menu">
          <div className="cms-menu-in">
            <nav className="cms-nav" aria-label="Sections">
              {SECTIONS.map(([id, label, note]) => (
                <button key={id} type="button" className={section === id ? "active" : ""} onClick={() => { setSection(id); setMenuOpen(false); }}>
                  <span>{label}</span>
                  <small>{note}</small>
                </button>
              ))}
            </nav>
            <div className="cms-side-foot">
              <a className="cms-link" href="/" target="_blank" rel="noopener noreferrer">View site</a>
              <button type="button" onClick={() => void logout()}>Sign out</button>
            </div>
          </div>
        </div>
      </aside>
      <div className="cms-main">
        <header className="cms-top">
          <div>
            <p className="cms-kicker">{currentSection[1]}</p>
            <h1>{currentSection[2]}</h1>
            <p className={`cms-status${failed ? " error" : ""}`}>{message}</p>
          </div>
          <button className="primary" type="button" disabled={pending} onClick={() => void publish()}>{pending ? "Publishing…" : "Publish"}</button>
        </header>
        <div className="cms-stage">
      <section className="cms-panel" id="site" hidden={section !== "site"}>
        <div className="cms-grid">
          <Field label="Browser title"><input value={site.title} onChange={(event) => patch((current) => ({ ...current, title: event.target.value }))} /></Field>
          <Field label="Year"><input value={site.year} onChange={(event) => patch((current) => ({ ...current, year: Number(event.target.value) }))} /></Field>
          <Field label="Description" wide><textarea value={site.description} onChange={(event) => patch((current) => ({ ...current, description: event.target.value }))} /></Field>
          <Field label="Accent"><input type="color" value={site.accent} onChange={(event) => patch((current) => ({ ...current, accent: event.target.value }))} /></Field>
          <Field label="Background"><input type="color" value={site.background} onChange={(event) => patch((current) => ({ ...current, background: event.target.value }))} /></Field>
          <Field label="Text"><input type="color" value={site.text} onChange={(event) => patch((current) => ({ ...current, text: event.target.value }))} /></Field>
          <Field label="Light intensity"><input type="number" min="0.4" max="1.6" step="0.1" value={site.intensity} onChange={(event) => patch((current) => ({ ...current, intensity: Number(event.target.value) }))} /></Field>
        </div>
      </section>

      <section className="cms-panel" id="hero" hidden={section !== "hero"}>
        <div className="cms-grid">
          <Field label="Scene"><input value={site.hero.scene} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, scene: event.target.value } }))} /></Field>
          <Field label="Location"><input value={site.hero.location} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, location: event.target.value } }))} /></Field>
          <Field label="First name"><input value={site.hero.first} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, first: event.target.value } }))} /></Field>
          <Field label="Last name"><input value={site.hero.last} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, last: event.target.value } }))} /></Field>
          <Field label="Availability" wide><input value={site.hero.availability} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, availability: event.target.value } }))} /></Field>
          <Field label="Tagline" wide><textarea value={site.hero.tagline} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, tagline: event.target.value } }))} /></Field>
          <Field label="Nav button"><input value={site.hero.talk} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, talk: event.target.value } }))} /></Field>
          <Field label="Primary button"><input value={site.hero.primaryLabel} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, primaryLabel: event.target.value } }))} /></Field>
          <Field label="Primary link"><input value={site.hero.primaryHref} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, primaryHref: event.target.value } }))} /></Field>
          <Field label="Secondary button"><input value={site.hero.secondaryLabel} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, secondaryLabel: event.target.value } }))} /></Field>
          <Field label="Secondary link"><input value={site.hero.secondaryHref} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, secondaryHref: event.target.value } }))} /></Field>
          <Field label="Portrait caption"><input value={site.hero.frame} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, frame: event.target.value } }))} /></Field>
          <Field label="Reveal hint"><input value={site.hero.hint} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, hint: event.target.value } }))} /></Field>
          <Field label="Portrait description"><input value={site.hero.portrait.alt} onChange={(event) => patch((current) => ({ ...current, hero: { ...current.hero, portrait: { ...current.hero.portrait, alt: event.target.value } } }))} /></Field>
          <ImageField label="Photo" value={site.hero.portrait.photo} onChange={(photo) => patch((current) => ({ ...current, hero: { ...current.hero, portrait: { ...current.hero.portrait, photo } } }))} />
          <ImageField label="Cartoon cover" value={site.hero.portrait.cover} onChange={(cover) => patch((current) => ({ ...current, hero: { ...current.hero, portrait: { ...current.hero.portrait, cover } } }))} />
          <StringList label="Roles" items={site.roles} addLabel="Add role" placeholder="Role" onChange={(roles) => patch((current) => ({ ...current, roles }))} />
        </div>
      </section>

      <section className="cms-panel" id="story" hidden={section !== "story"}>
        <Field label="Label"><input value={site.manifesto.label} onChange={(event) => patch((current) => ({ ...current, manifesto: { ...current.manifesto, label: event.target.value } }))} /></Field>
        {site.manifesto.words.map((word, index) => (
          <div className="cms-item" key={index} style={{ gridTemplateColumns: "1fr auto auto auto auto" }}>
            <input value={word.text} onChange={(event) => patch((current) => {
              const words = current.manifesto.words.slice();
              words[index] = { ...word, text: event.target.value };
              return { ...current, manifesto: { ...current.manifesto, words } };
            })} />
            <label className="cms-field cms-check"><input type="checkbox" checked={Boolean(word.italic)} onChange={(event) => patch((current) => {
              const words = current.manifesto.words.slice();
              words[index] = { ...word, italic: event.target.checked || undefined };
              return { ...current, manifesto: { ...current.manifesto, words } };
            })} /><span>Italic</span></label>
            <label className="cms-field cms-check"><input type="checkbox" checked={Boolean(word.accent)} onChange={(event) => patch((current) => {
              const words = current.manifesto.words.slice();
              words[index] = { ...word, accent: event.target.checked || undefined };
              return { ...current, manifesto: { ...current.manifesto, words } };
            })} /><span>Accent</span></label>
            <IconButton label="Up" name="up" onClick={() => patch((current) => ({ ...current, manifesto: { ...current.manifesto, words: move(current.manifesto.words, index, -1) } }))} />
            <IconButton label="Delete" name="delete" disabled={site.manifesto.words.length === 1} onClick={() => patch((current) => ({ ...current, manifesto: { ...current.manifesto, words: current.manifesto.words.filter((_, item) => item !== index) } }))} />
          </div>
        ))}
        <div className="cms-actions" style={{ marginTop: 12 }}>
          <button type="button" onClick={() => patch((current) => ({ ...current, manifesto: { ...current.manifesto, words: [...current.manifesto.words, { text: "word" }] } }))}>Add word</button>
        </div>
      </section>

      <section className="cms-panel" id="stack" hidden={section !== "stack"}>
        <StringList label="Technologies" items={site.stack} addLabel="Add technology" placeholder="Technology" onChange={(stack) => patch((current) => ({ ...current, stack }))} />
        <span className="cms-kicker">Navigation</span>
        {site.nav.map((item, index) => (
          <div className="cms-grid" key={index} style={{ marginTop: 12 }}>
            <Field label={`Link ${index + 1}`}><input value={item.label} onChange={(event) => patch((current) => {
              const nav = current.nav.slice();
              nav[index] = { ...item, label: event.target.value };
              return { ...current, nav };
            })} /></Field>
            <Field label="Target"><input value={item.href} onChange={(event) => patch((current) => {
              const nav = current.nav.slice();
              nav[index] = { ...item, href: event.target.value };
              return { ...current, nav };
            })} /></Field>
            <div className="cms-actions">
              <IconButton label="Up" name="up" onClick={() => patch((current) => ({ ...current, nav: move(current.nav, index, -1) }))} />
              <IconButton label="Down" name="down" onClick={() => patch((current) => ({ ...current, nav: move(current.nav, index, 1) }))} />
              <IconButton label="Delete" name="delete" disabled={site.nav.length === 1} onClick={() => patch((current) => ({ ...current, nav: current.nav.filter((_, itemIndex) => itemIndex !== index) }))} />
            </div>
          </div>
        ))}
        <div className="cms-actions" style={{ marginTop: 12 }}>
          <button type="button" onClick={() => patch((current) => ({ ...current, nav: [...current.nav, { href: "#section", label: "New" }] }))}>Add link</button>
        </div>
        <div className="cms-grid" style={{ marginTop: 18 }}>
          {site.chapters.map((chapter, index) => (
            <Field key={index} label={`Chapter ${index + 1}`}><input value={chapter.name} onChange={(event) => patch((current) => {
              const chapters = current.chapters.slice();
              chapters[index] = { name: event.target.value };
              return { ...current, chapters };
            })} /></Field>
          ))}
        </div>
      </section>

      <section className="cms-panel" id="work" hidden={section !== "work"}>
        <div className="cms-grid">
          <Field label="Section label"><input value={site.work.label} onChange={(event) => patch((current) => ({ ...current, work: { ...current.work, label: event.target.value } }))} /></Field>
          <Field label="Scroll hint"><input value={site.work.hint} onChange={(event) => patch((current) => ({ ...current, work: { ...current.work, hint: event.target.value } }))} /></Field>
          <Field label="Heading"><input value={site.work.title} onChange={(event) => patch((current) => ({ ...current, work: { ...current.work, title: event.target.value } }))} /></Field>
          <Field label="Italic word"><input value={site.work.titleEm} onChange={(event) => patch((current) => ({ ...current, work: { ...current.work, titleEm: event.target.value } }))} /></Field>
        </div>
        <div className="cms-actions" style={{ marginTop: 16 }}>
          <button className="primary" type="button" onClick={addProject}>Add project</button>
        </div>
        {site.projects.map((project, index) => {
          const open = editing === index;
          return (
            <article className="cms-item" id={`project-${index}`} key={index}>
              <div className="cms-project">
                <img src={project.image} alt="" />
                <div>
                  <strong>{projectTitle(project.title) || `Project ${index + 1}`}</strong>
                  <p>{project.summary}</p>
                </div>
                <div className="cms-actions">
                  <IconButton label={open ? "Close" : "Edit"} name={open ? "close" : "edit"} onClick={() => setEditing(open ? null : index)} />
                  <IconButton label="Up" name="up" onClick={() => patch((current) => ({ ...current, projects: move(current.projects, index, -1) }))} />
                  <IconButton label="Down" name="down" onClick={() => patch((current) => ({ ...current, projects: move(current.projects, index, 1) }))} />
                  <IconButton label={confirmDelete === index ? "Confirm delete" : "Delete"} name={confirmDelete === index ? "check" : "delete"} className={confirmDelete === index ? "danger" : ""} onClick={() => deleteProject(index)} />
                </div>
              </div>
              {open ? (
                <div className="cms-grid">
                  <Field label="Meta"><input value={project.meta} onChange={(event) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...project, meta: event.target.value };
                    return { ...current, projects };
                  })} /></Field>
                  <Field label="Size">
                    <select value={project.scale} onChange={(event) => patch((current) => {
                      const projects = current.projects.slice();
                      projects[index] = { ...project, scale: event.target.value === "md" ? "md" : "lg" };
                      return { ...current, projects };
                    })}>
                      <option value="lg">Large title</option>
                      <option value="md">Medium title</option>
                    </select>
                  </Field>
                  <Field label="Summary" wide><textarea value={project.summary} onChange={(event) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...project, summary: event.target.value };
                    return { ...current, projects };
                  })} /></Field>
                  <Field label="Image description"><input value={project.alt} onChange={(event) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...project, alt: event.target.value };
                    return { ...current, projects };
                  })} /></Field>
                  <Field label="Image focus"><input value={project.position || ""} placeholder="left top" onChange={(event) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...project, position: event.target.value };
                    return { ...current, projects };
                  })} /></Field>
                  <ImageField label="Image" value={project.image} onChange={(image) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...current.projects[index], image };
                    return { ...current, projects };
                  })} />
                  {project.title.map((part, partIndex) => (
                    <TitleEditor key={partIndex} part={part} onChange={(next) => patch((current) => {
                      const title = current.projects[index].title.slice();
                      title[partIndex] = next;
                      const projects = current.projects.slice();
                      projects[index] = { ...current.projects[index], title };
                      return { ...current, projects };
                    })} onRemove={() => patch((current) => {
                      if (current.projects[index].title.length === 1) return current;
                      const projects = current.projects.slice();
                      projects[index] = { ...current.projects[index], title: current.projects[index].title.filter((_, item) => item !== partIndex) };
                      return { ...current, projects };
                    })} />
                  ))}
                  <div className="cms-actions">
                    <button type="button" onClick={() => patch((current) => {
                      const projects = current.projects.slice();
                      projects[index] = { ...current.projects[index], title: [...current.projects[index].title, { text: " word" }] };
                      return { ...current, projects };
                    })}>Add title part</button>
                  </div>
                  <Field label="Link URL"><input value={project.link?.href || ""} placeholder="https:// or leave blank" onChange={(event) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...current.projects[index], link: { href: event.target.value, label: current.projects[index].link?.label || "View" } };
                    return { ...current, projects };
                  })} /></Field>
                  <Field label="Link label"><input value={project.link?.label || ""} onChange={(event) => patch((current) => {
                    const projects = current.projects.slice();
                    projects[index] = { ...current.projects[index], link: { href: current.projects[index].link?.href || "", label: event.target.value } };
                    return { ...current, projects };
                  })} /></Field>
                </div>
              ) : null}
            </article>
          );
        })}
        <h2 style={{ marginTop: 28 }}>Closing card</h2>
        <div className="cms-grid">
          <Field label="Label"><input value={site.cta.meta} onChange={(event) => patch((current) => ({ ...current, cta: { ...current.cta, meta: event.target.value } }))} /></Field>
          <Field label="Action"><input value={site.cta.label} onChange={(event) => patch((current) => ({ ...current, cta: { ...current.cta, label: event.target.value } }))} /></Field>
          <Field label="Title"><input value={site.cta.title} onChange={(event) => patch((current) => ({ ...current, cta: { ...current.cta, title: event.target.value } }))} /></Field>
          <Field label="Italic word"><input value={site.cta.titleEm} onChange={(event) => patch((current) => ({ ...current, cta: { ...current.cta, titleEm: event.target.value } }))} /></Field>
          <Field label="Link"><input value={site.cta.href} onChange={(event) => patch((current) => ({ ...current, cta: { ...current.cta, href: event.target.value } }))} /></Field>
        </div>
      </section>

      <section className="cms-panel" id="reel" hidden={section !== "reel"}>
        <div className="cms-grid">
          <Field label="Label"><input value={site.reel.label} onChange={(event) => patch((current) => ({ ...current, reel: { ...current.reel, label: event.target.value } }))} /></Field>
          <Field label="Italic words"><input value={site.reel.titleEm} onChange={(event) => patch((current) => ({ ...current, reel: { ...current.reel, titleEm: event.target.value } }))} /></Field>
          <Field label="Title" wide><input value={site.reel.title} onChange={(event) => patch((current) => ({ ...current, reel: { ...current.reel, title: event.target.value } }))} /></Field>
        </div>
        <span className="cms-kicker">Jobs</span>
        {site.jobs.map((job, index) => (
          <article className="cms-item" key={index}>
            <div className="cms-row-actions">
              <strong>{job.role || `Job ${index + 1}`}</strong>
              <IconButton label="Up" name="up" onClick={() => patch((current) => ({ ...current, jobs: move(current.jobs, index, -1) }))} />
              <IconButton label="Down" name="down" onClick={() => patch((current) => ({ ...current, jobs: move(current.jobs, index, 1) }))} />
              <IconButton label="Delete" name="delete" disabled={site.jobs.length === 1} onClick={() => patch((current) => ({ ...current, jobs: current.jobs.filter((_, item) => item !== index) }))} />
            </div>
            <div className="cms-grid">
              <Field label="Year"><input value={job.years} onChange={(event) => patch((current) => {
                const jobs = current.jobs.slice();
                jobs[index] = { ...job, years: event.target.value };
                return { ...current, jobs };
              })} /></Field>
              <Field label="Through"><input value={job.yearsEm} onChange={(event) => patch((current) => {
                const jobs = current.jobs.slice();
                jobs[index] = { ...job, yearsEm: event.target.value };
                return { ...current, jobs };
              })} /></Field>
              <Field label="Role" wide><input value={job.role} onChange={(event) => patch((current) => {
                const jobs = current.jobs.slice();
                jobs[index] = { ...job, role: event.target.value };
                return { ...current, jobs };
              })} /></Field>
              <Field label="Place" wide><input value={job.place} onChange={(event) => patch((current) => {
                const jobs = current.jobs.slice();
                jobs[index] = { ...job, place: event.target.value };
                return { ...current, jobs };
              })} /></Field>
              <Field label="Summary" wide><textarea value={job.summary} onChange={(event) => patch((current) => {
                const jobs = current.jobs.slice();
                jobs[index] = { ...job, summary: event.target.value };
                return { ...current, jobs };
              })} /></Field>
            </div>
          </article>
        ))}
        <div className="cms-actions" style={{ marginTop: 12 }}>
          <button type="button" onClick={() => patch((current) => ({ ...current, jobs: [...current.jobs, { years: "2026", yearsEm: "—Now", role: "New role", place: "City", summary: "What you did." }] }))}>Add job</button>
        </div>
        <span className="cms-kicker">Stats</span>
        {site.stats.map((stat, index) => (
          <div className="cms-grid" key={index} style={{ marginTop: 12 }}>
            <Field label="Number"><input value={stat.to} onChange={(event) => patch((current) => {
              const stats = current.stats.slice();
              stats[index] = { ...stat, to: Number(event.target.value) };
              return { ...current, stats };
            })} /></Field>
            <Field label="Decimals"><input value={stat.decimals} onChange={(event) => patch((current) => {
              const stats = current.stats.slice();
              stats[index] = { ...stat, decimals: Number(event.target.value) };
              return { ...current, stats };
            })} /></Field>
            <Field label="Suffix"><input value={stat.suffix} onChange={(event) => patch((current) => {
              const stats = current.stats.slice();
              stats[index] = { ...stat, suffix: event.target.value };
              return { ...current, stats };
            })} /></Field>
            <Field label="Label"><input value={stat.label} onChange={(event) => patch((current) => {
              const stats = current.stats.slice();
              stats[index] = { ...stat, label: event.target.value };
              return { ...current, stats };
            })} /></Field>
            <div className="cms-actions">
              <IconButton label="Up" name="up" onClick={() => patch((current) => ({ ...current, stats: move(current.stats, index, -1) }))} />
              <IconButton label="Down" name="down" onClick={() => patch((current) => ({ ...current, stats: move(current.stats, index, 1) }))} />
              <IconButton label="Delete" name="delete" disabled={site.stats.length === 1} onClick={() => patch((current) => ({ ...current, stats: current.stats.filter((_, item) => item !== index) }))} />
            </div>
          </div>
        ))}
        <div className="cms-actions" style={{ marginTop: 12 }}>
          <button type="button" onClick={() => patch((current) => ({ ...current, stats: [...current.stats, { to: 1, decimals: 0, suffix: "", label: "New stat" }] }))}>Add stat</button>
        </div>
      </section>

      <section className="cms-panel" id="contact" hidden={section !== "contact"}>
        <div className="cms-grid">
          <Field label="Label" wide><input value={site.contact.label} onChange={(event) => patch((current) => ({ ...current, contact: { ...current.contact, label: event.target.value } }))} /></Field>
          <Field label="Title"><input value={site.contact.title} onChange={(event) => patch((current) => ({ ...current, contact: { ...current.contact, title: event.target.value } }))} /></Field>
          <Field label="Italic word"><input value={site.contact.titleEm} onChange={(event) => patch((current) => ({ ...current, contact: { ...current.contact, titleEm: event.target.value } }))} /></Field>
          <Field label="Email" wide><input value={site.contact.email} onChange={(event) => patch((current) => ({ ...current, contact: { ...current.contact, email: event.target.value } }))} /></Field>
          <Field label="Footer note"><input value={site.contact.note} onChange={(event) => patch((current) => ({ ...current, contact: { ...current.contact, note: event.target.value } }))} /></Field>
          <Field label="Ending"><input value={site.contact.end} onChange={(event) => patch((current) => ({ ...current, contact: { ...current.contact, end: event.target.value } }))} /></Field>
        </div>
        <span className="cms-kicker">Links</span>
        {site.contact.links.map((link, index) => (
          <div className="cms-grid" key={index} style={{ marginTop: 12 }}>
            <Field label="Label"><input value={link.label} onChange={(event) => patch((current) => {
              const links = current.contact.links.slice();
              links[index] = { ...link, label: event.target.value };
              return { ...current, contact: { ...current.contact, links } };
            })} /></Field>
            <Field label="URL"><input value={link.href} onChange={(event) => patch((current) => {
              const links = current.contact.links.slice();
              links[index] = { ...link, href: event.target.value };
              return { ...current, contact: { ...current.contact, links } };
            })} /></Field>
            <div className="cms-actions">
              <IconButton label="Up" name="up" onClick={() => patch((current) => ({ ...current, contact: { ...current.contact, links: move(current.contact.links, index, -1) } }))} />
              <IconButton label="Down" name="down" onClick={() => patch((current) => ({ ...current, contact: { ...current.contact, links: move(current.contact.links, index, 1) } }))} />
              <IconButton label="Delete" name="delete" disabled={site.contact.links.length === 1} onClick={() => patch((current) => ({ ...current, contact: { ...current.contact, links: current.contact.links.filter((_, item) => item !== index) } }))} />
            </div>
          </div>
        ))}
        <div className="cms-actions" style={{ marginTop: 12 }}>
          <button type="button" onClick={() => patch((current) => ({ ...current, contact: { ...current.contact, links: [...current.contact.links, { href: "https://example.com", label: "New" }] } }))}>Add link</button>
        </div>
      </section>
        </div>
      </div>
    </main>
  );
}
