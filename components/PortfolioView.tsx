"use client";

import { useEffect, useRef } from "react";
import { PortfolioEngine } from "@/lib/engine";
import type { Site, TitlePart } from "@/lib/site";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function Letters({ word, start }: { word: string; start: number }) {
  return word.split("").map((ch, i) => (
    <span key={`${ch}-${i}`} className="ltr" style={{ transitionDelay: `${(start + i * 0.06).toFixed(2)}s` }}>
      {ch}
    </span>
  ));
}

function Title({ parts }: { parts: TitlePart[] }) {
  return parts.map((part, i) =>
    part.em ? (
      <span key={i} style={{ fontStyle: "italic", color: part.accent ? "var(--accent)" : undefined }}>
        {part.text}
      </span>
    ) : (
      <span key={i}>{part.text}</span>
    )
  );
}

export function PortfolioView({ site }: { site: Site }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const engine = new PortfolioEngine({
      root,
      accent: site.accent,
      intensity: site.intensity,
      roles: site.roles,
      sceneNames: site.chapters.map((chapter) => chapter.name),
      projectCount: site.projects.length
    });
    engine.componentDidMount();
    return () => engine.componentWillUnmount();
  }, [site]);

  const lastStart = 0.9 + (site.hero.first.length - 1) * 0.06;
  const stack = [...site.stack, ...site.stack];

  return (
    <div
      ref={rootRef}
      data-ref="root"
      className="root"
      style={{ position: "relative", width: "100%", color: "var(--text)", background: "var(--bg)" }}
    >
      <canvas
        data-ref="cv"
        aria-hidden="true"
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          width: "100%",
          height: "100lvh",
          display: "block",
          zIndex: 0,
          background: "radial-gradient(ellipse at 70% 40%, #1A2429 0%, var(--bg) 65%)"
        }}
      />
      <div data-ref="prog" aria-hidden="true" style={{ position: "fixed", left: 0, top: 0, height: 2, width: 0, background: "var(--accent)", zIndex: 40 }} />

      <div
        className="mono hud"
        aria-hidden="true"
        style={{
          position: "fixed",
          zIndex: 35,
          left: 24,
          right: 24,
          bottom: 18,
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          fontSize: 11,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "rgba(232,236,241,0.6)",
          pointerEvents: "none"
        }}
      >
        <span data-ref="hud">Ch 00 — {site.chapters[0]?.name ?? "Prologue"}</span>
        <span data-ref="tc">00:00:00:00</span>
      </div>

      <header style={{ position: "sticky", top: 0, zIndex: 30, background: "rgba(6,7,11,0.45)", backdropFilter: "blur(18px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <nav style={{ maxWidth: 1360, margin: "0 auto", padding: "12px 28px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <a href="#top" className="serif" style={{ fontSize: 30, textDecoration: "none", letterSpacing: "-0.02em" }}>
            T<span style={{ fontStyle: "italic", color: "var(--accent)" }}>B</span>
          </a>
          <div className="mono navlinks" style={{ display: "flex", flexWrap: "wrap", gap: 26, fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase" }}>
            {site.nav.map((item) => (
              <a key={item.href} href={item.href} style={{ textDecoration: "none", padding: "14px 0" }}>
                {item.label}
              </a>
            ))}
          </div>
          <a
            href={`mailto:${site.contact.email}`}
            className="mag"
            style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 44, padding: "0 22px", border: "1px solid rgba(232,236,241,0.25)", borderRadius: 999, textDecoration: "none", fontSize: 14, fontWeight: 500 }}
          >
            Let&apos;s Talk <span aria-hidden="true">→</span>
          </a>
        </nav>
      </header>

      <main style={{ position: "relative", zIndex: 2 }}>
        <section id="top" style={{ position: "relative", minHeight: "calc(var(--stage, 900px) - var(--nav, 71px))", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
          <div
            data-ref="hero"
            className="hero-in"
            style={{ position: "relative", zIndex: 2, width: "100%", maxWidth: 1360, margin: "0 auto", padding: "120px 28px 100px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 40, pointerEvents: "none" }}
          >
            <div style={{ flex: "999 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 26 }}>
              <div className="mono hfade" style={{ display: "flex", flexWrap: "wrap", gap: 22, fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(232,236,241,0.75)", transitionDelay: "1.5s" }}>
                <span>{site.hero.scene}</span>
                <span>{site.hero.location}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--text)" }}>
                  <span className="dot" style={{ width: 8, height: 8, borderRadius: "50%", background: "#5BD18B" }} />
                  {site.hero.availability}
                </span>
              </div>
              <h1 className="serif" style={{ margin: 0, fontSize: "clamp(78px, 13vw, 220px)", lineHeight: 0.86, letterSpacing: "-0.035em", textShadow: "0 10px 60px rgba(0,0,0,0.5)" }}>
                <span className="mask">
                  <Letters word={site.hero.first} start={0.9} />
                </span>
                <br />
                <span className="mask" style={{ fontStyle: "italic", color: "var(--accent)" }}>
                  <Letters word={site.hero.last} start={lastStart} />
                </span>
              </h1>
              <div className="mono hfade" style={{ fontSize: "clamp(15px, 1.4vw, 19px)", letterSpacing: "0.06em", color: "var(--accent)", transitionDelay: "1.7s" }}>
                &gt; <span data-ref="role">{site.roles[0]}</span>
                <span aria-hidden="true" style={{ display: "inline-block", width: 10, height: "1.1em", marginLeft: 4, verticalAlign: -3, background: "var(--accent)" }} />
              </div>
              <p className="hfade" style={{ margin: 0, maxWidth: 540, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.5, color: "rgba(232,236,241,0.85)", transitionDelay: "1.85s" }}>
                {site.hero.tagline}
              </p>
              <div className="hfade" style={{ display: "flex", flexWrap: "wrap", gap: 14, pointerEvents: "auto", transitionDelay: "2s" }}>
                <a href="#credits" className="mag" style={{ display: "inline-flex", alignItems: "center", minHeight: 52, padding: "0 30px", borderRadius: 999, background: "var(--accent)", color: "#0A0A0B", textDecoration: "none", fontWeight: 600, fontSize: 15 }}>
                  Get in touch
                </a>
                <a href="#story" className="mag" style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 52, padding: "0 30px", borderRadius: 999, border: "1px solid rgba(232,236,241,0.3)", background: "rgba(6,7,11,0.35)", backdropFilter: "blur(10px)", textDecoration: "none", fontWeight: 500, fontSize: 15 }}>
                  Begin the story <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>
            <figure className="hfade hero-fig" style={{ flex: "0 1 clamp(300px, 34vw, 480px)", maxWidth: 480, margin: 0, pointerEvents: "auto", transitionDelay: "2.1s" }}>
              <div className="tilt feather" style={{ position: "relative", aspectRatio: "4 / 5", overflow: "hidden" }}>
                <img
                  data-ref="revImg"
                  src={site.hero.portrait.photo}
                  data-cover={site.hero.portrait.cover}
                  alt={site.hero.portrait.alt}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
                <canvas data-ref="revCv" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "pan-y", cursor: "crosshair" }} />
              </div>
              <figcaption className="mono" style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 11, letterSpacing: "0.14em", color: "rgba(232,236,241,0.6)", textTransform: "uppercase" }}>
                <span>Frame 001</span>
                <span data-ref="revHint" style={{ color: "var(--accent)" }}>{site.hero.hint}</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="story" data-ref="man" data-scene="1" style={{ position: "relative", height: "calc(var(--stage, 900px) * 2.6)" }}>
          <div style={{ position: "sticky", top: 0, height: "var(--stage, 900px)", display: "flex", alignItems: "center", overflow: "hidden" }}>
            <div style={{ width: "100%", maxWidth: 1180, margin: "0 auto", padding: "0 28px", boxSizing: "border-box" }}>
              <div className="mono" style={{ fontSize: 12, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 32 }}>
                {site.manifesto.label}
              </div>
              <p className="serif" style={{ margin: 0, fontSize: "clamp(34px, 5.2vw, 84px)", lineHeight: 1.04, letterSpacing: "-0.02em" }}>
                {site.manifesto.words.map((word, i) => (
                  <span
                    key={i}
                    className="w"
                    style={{ fontStyle: word.italic ? "italic" : undefined, color: word.accent ? "var(--accent)" : undefined }}
                  >
                    {word.text}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </section>

        <section id="stack" aria-label="Tech stack" style={{ position: "relative", borderTop: "1px solid rgba(255,255,255,0.08)", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "26px 0", overflow: "hidden", background: "rgba(6,7,11,0.55)", backdropFilter: "blur(12px)" }}>
          <div data-ref="mq" style={{ display: "flex", width: "max-content", gap: 56, willChange: "transform" }}>
            {stack.map((name, i) => (
              <span key={`${name}-${i}`} className="serif mq-item">
                {name}
                <span className="mq-mark" aria-hidden="true">✦</span>
              </span>
            ))}
          </div>
        </section>

        <section id="work" data-ref="work" data-scene="2" style={{ position: "relative", height: "calc(var(--stage, 900px) * 3.4)" }}>
          <div data-ref="workStage" style={{ position: "sticky", top: 0, height: "var(--stage, 900px)", overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
            <div style={{ padding: "0 28px", maxWidth: 1360, width: "100%", margin: "0 auto", boxSizing: "border-box", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
              <div>
                <div className="mono" style={{ fontSize: 12, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 14 }}>
                  {site.work.label}
                </div>
                <h2 className="serif" style={{ margin: 0, fontSize: "clamp(44px, 6vw, 96px)", lineHeight: 0.9, letterSpacing: "-0.03em" }}>
                  {site.work.title}
                  <span style={{ fontStyle: "italic" }}>{site.work.titleEm}</span>
                </h2>
              </div>
              <div className="mono" style={{ fontSize: 12, letterSpacing: "0.16em", color: "rgba(232,236,241,0.7)" }}>
                <span data-ref="workCount">01</span> / {pad(site.projects.length)} — {site.work.hint}
              </div>
            </div>
            <div data-ref="track" style={{ display: "flex", gap: 32, padding: "0 max(28px, calc((100% - 1360px) / 2 + 28px))", width: "max-content", willChange: "transform" }}>
              {site.projects.map((project, index) => (
                <article key={project.meta} className="panel tilt card">
                  <img src={project.image} alt={project.alt} style={project.position ? { objectPosition: project.position } : undefined} />
                  <div className="card-shade" />
                  <div className={`card-copy${project.link ? " split" : ""}`}>
                    <div style={project.link ? { maxWidth: 600 } : undefined}>
                      <div className="mono card-kicker">{pad(index + 1)} · {project.meta}</div>
                      <h3 className={`serif card-title ${project.scale}`}>
                        <Title parts={project.title} />
                      </h3>
                      <p className="card-summary" style={project.link ? undefined : { maxWidth: 560 }}>{project.summary}</p>
                    </div>
                    {project.link ? (
                      <a href={project.link.href} className="mag card-link">
                        {project.link.label} <span aria-hidden="true">↗</span>
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
              <a href={site.cta.href} className="panel cta-card">
                <span className="mono" style={{ fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(232,236,241,0.7)" }}>{site.cta.meta}</span>
                <span className="serif" style={{ fontSize: "clamp(40px, 4.5vw, 72px)", lineHeight: 0.95, letterSpacing: "-0.03em" }}>
                  {site.cta.title}
                  <span style={{ fontStyle: "italic", color: "var(--accent)" }}>{site.cta.titleEm}</span>
                </span>
                <span style={{ fontSize: 16 }}>{site.cta.label}</span>
              </a>
            </div>
          </div>
        </section>

        <section id="reel" data-ref="reel" data-scene="3" style={{ position: "relative", background: "rgba(6,7,11,0.6)", backdropFilter: "blur(6px)", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ maxWidth: 1240, margin: "0 auto", padding: "140px 28px 120px" }}>
            <div className="reveal" style={{ marginBottom: 72 }}>
              <div className="mono" style={{ fontSize: 12, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 18 }}>
                {site.reel.label}
              </div>
              <h2 className="serif" style={{ margin: 0, fontSize: "clamp(46px, 7vw, 108px)", lineHeight: 0.9, letterSpacing: "-0.03em" }}>
                {site.reel.title}
                <span style={{ fontStyle: "italic" }}>{site.reel.titleEm}</span>
              </h2>
            </div>
            <div data-ref="tl" style={{ position: "relative", paddingLeft: 40 }}>
              <div aria-hidden="true" style={{ position: "absolute", left: 6, top: 0, bottom: 0, width: 2, background: "rgba(232,236,241,0.12)" }} />
              <div data-ref="line" aria-hidden="true" style={{ position: "absolute", left: 6, top: 0, bottom: 0, width: 2, background: "var(--accent)", transformOrigin: "top", transform: "scaleY(0)", boxShadow: "0 0 18px var(--accent)" }} />
              {site.jobs.map((job) => (
                <article key={job.role} className="job reveal" style={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "12px 48px", padding: "36px 0" }}>
                  <span className="job-dot" aria-hidden="true" />
                  <div className="serif yr" style={{ flex: "0 0 280px", fontSize: "clamp(46px, 5vw, 78px)", lineHeight: 1, letterSpacing: "-0.03em" }}>
                    {job.years}
                    <span style={{ fontStyle: "italic" }}>{job.yearsEm}</span>
                  </div>
                  <div style={{ flex: "999 1 400px", minWidth: 0 }}>
                    <h3 style={{ margin: "0 0 6px", fontSize: 25, fontWeight: 600 }}>{job.role}</h3>
                    <div className="mono" style={{ fontSize: 13, letterSpacing: "0.08em", color: "var(--accent)", marginBottom: 12 }}>{job.place}</div>
                    <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: "rgba(232,236,241,0.72)", maxWidth: 620 }}>{job.summary}</p>
                  </div>
                </article>
              ))}
            </div>
            <div style={{ marginTop: 120, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 0 }}>
              {site.stats.map((stat, index) => (
                <div key={stat.label} className="reveal stat" style={{ transitionDelay: `${index * 0.1}s` }}>
                  <div className="serif stat-num">
                    <span className="count" data-to={stat.to} data-dec={stat.decimals}>{stat.to}</span>
                    {stat.suffix ? <span style={{ color: "var(--accent)" }}>{stat.suffix}</span> : null}
                  </div>
                  <div className="mono stat-label">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="credits" data-scene="4" style={{ position: "relative", minHeight: "var(--stage, 900px)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ maxWidth: 1100, margin: "0 auto", padding: "140px 28px 60px", boxSizing: "border-box", width: "100%", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 32 }}>
            <div className="mono reveal" style={{ fontSize: 12, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--accent)" }}>
              {site.contact.label}
            </div>
            <h2 className="serif reveal" style={{ margin: 0, fontSize: "clamp(64px, 11vw, 176px)", lineHeight: 0.86, letterSpacing: "-0.035em", textShadow: "0 10px 60px rgba(0,0,0,0.6)" }}>
              {site.contact.title}
              <span style={{ fontStyle: "italic", color: "var(--accent)" }}>{site.contact.titleEm}</span>
            </h2>
            <a href={`mailto:${site.contact.email}`} className="serif reveal" style={{ fontSize: "clamp(26px, 3.2vw, 44px)", textDecoration: "underline", textDecorationThickness: 1, textUnderlineOffset: 10, padding: "8px 0" }}>
              {site.contact.email}
            </a>
            <div className="reveal" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 24 }}>
              {site.contact.links.map((link) => (
                <a key={link.href} href={link.href} className="mag pill">{link.label}</a>
              ))}
            </div>
          </div>
          <div className="mono" style={{ maxWidth: 1360, width: "100%", margin: "0 auto", padding: "28px 28px 64px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(232,236,241,0.55)" }}>
            <span>© {site.year} Tanmoy Barua</span>
            <span>{site.contact.note}</span>
            <span>{site.contact.end}</span>
          </div>
        </section>
      </main>
    </div>
  );
}
