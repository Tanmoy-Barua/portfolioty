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

const site: Site = {
  title: "Tanmoy Barua — Portfolio",
  description: "Cinematic portfolio of Tanmoy Barua, a full-stack engineer in Los Angeles.",
  accent: "#9ED4F5",
  background: "#06070B",
  text: "#E8ECF1",
  intensity: 1,
  year: 2026,
  chapters: [
    { name: "Prologue" },
    { name: "The Craft" },
    { name: "Selected Work" },
    { name: "The Reel" },
    { name: "Fin" }
  ],
  nav: [
    { href: "#story", label: "Story" },
    { href: "#work", label: "Work" },
    { href: "#reel", label: "Experience" },
    { href: "#credits", label: "Contact" }
  ],
  hero: {
    scene: "Scene 01",
    location: "Los Angeles, CA",
    availability: "Available for opportunities",
    first: "Tanmoy",
    last: "Barua",
    tagline: "Five years shipping scalable products with JavaScript, React, Node.js and the cloud. Touch or move — the light follows.",
    portrait: {
      photo: "/assets/profile2.jpeg",
      cover: "/assets/cartoonprofile.png",
      alt: "Portrait of Tanmoy Barua"
    },
    hint: "Move to reveal ↔"
  },
  roles: [
    "Full-Stack Developer",
    "Software Engineer",
    "Open-Source Author",
    "React + Node.js"
  ],
  manifesto: {
    label: "Chapter 01 — The Craft",
    words: [
      { text: "I" },
      { text: "build" },
      { text: "software" },
      { text: "the" },
      { text: "way" },
      { text: "films", italic: true, accent: true },
      { text: "get" },
      { text: "made" },
      { text: "—" },
      { text: "frame" },
      { text: "by" },
      { text: "frame," },
      { text: "every" },
      { text: "cut" },
      { text: "intentional.", italic: true },
      { text: "From" },
      { text: "the" },
      { text: "database" },
      { text: "query" },
      { text: "to" },
      { text: "the" },
      { text: "last" },
      { text: "pixel,", italic: true, accent: true },
      { text: "I" },
      { text: "care" },
      { text: "how" },
      { text: "it" },
      { text: "performs," },
      { text: "how" },
      { text: "it" },
      { text: "scales," },
      { text: "and" },
      { text: "how" },
      { text: "it" },
      { text: "feels.", italic: true, accent: true }
    ]
  },
  stack: [
    "JavaScript", "TypeScript", "Node.js", "React", "Next.js", "AWS",
    "Docker", "PostgreSQL", "MongoDB", "GraphQL", "REST API", "Git"
  ],
  work: {
    label: "Chapter 02 — Selected Work",
    title: "Things I've ",
    titleEm: "built",
    hint: "keep scrolling →"
  },
  projects: [
    {
      meta: "Open Source · NPM",
      title: [{ text: "SQL\u2011" }, { text: "Sanitizer", em: true, accent: true }],
      scale: "lg",
      summary: "Cleans user input before it reaches your queries. 500+ weekly downloads.",
      image: "/assets/sql-sanitizer.jpg",
      alt: "SQL-Sanitizer code example in an editor",
      position: "left top",
      link: { href: "https://www.npmjs.com/~tanmoy_barua", label: "View on NPM" }
    },
    {
      meta: "Community · Firebase",
      title: [{ text: "California Buddhist " }, { text: "Meditation Center", em: true }],
      scale: "md",
      summary: "Built and maintain the center's Firebase-backed website. [ADD: what it lets visitors do]",
      image: "/assets/meditation-center.jpg",
      alt: "California Buddhist Meditation Center website homepage"
    },
    {
      meta: "Product · Personal Finance",
      title: [{ text: "Debt " }, { text: "Destroyer", em: true, accent: true }],
      scale: "lg",
      summary: "A personal finance app for tracking and paying down debt. [ADD: stack + live link]",
      image: "/assets/debt-destroyer.jpg",
      alt: "Debt Destroyer dashboard showing balances and payoff progress"
    }
  ],
  cta: {
    meta: "04 · Coming soon",
    title: "Your project, ",
    titleEm: "next.",
    href: "#credits",
    label: "Let's talk →"
  },
  reel: {
    label: "Chapter 03 — The Reel",
    title: "Building products at ",
    titleEm: "leading companies"
  },
  jobs: [
    {
      years: "2023",
      yearsEm: "—Now",
      role: "Full Stack JavaScript Developer",
      place: "MakeUp Coders · Los Angeles, CA",
      summary: "Scalable web applications with modern JavaScript frameworks and cloud technologies."
    },
    {
      years: "2022",
      yearsEm: "—23",
      role: "Associate Senior Software Engineer",
      place: "Coditas Solutions LLP · Bengaluru, India",
      summary: "Enterprise applications with a focus on performance optimization and code quality."
    },
    {
      years: "2021",
      yearsEm: "—22",
      role: "Software Engineer",
      place: "Nagarro · Gurugram, India",
      summary: "Full-stack applications using Node.js and React."
    }
  ],
  stats: [
    { to: 500, decimals: 0, suffix: "+", label: "NPM downloads / week" },
    { to: 3.9, decimals: 1, suffix: "", label: "GPA · M.S. CS, Westcliff" },
    { to: 30, decimals: 0, suffix: "%", label: "Performance boost" },
    { to: 85, decimals: 0, suffix: "%", label: "Code coverage" }
  ],
  contact: {
    label: "Final Chapter — Open to new opportunities",
    title: "Let's work ",
    titleEm: "together",
    email: "tanmoy.b.dev@gmail.com",
    links: [
      { href: "https://linkedin.com/in/tanmoybarua", label: "LinkedIn ↗" },
      { href: "https://github.com/Tanmoy-Barua", label: "GitHub ↗" },
      { href: "https://www.npmjs.com/~tanmoy_barua", label: "NPM ↗" }
    ],
    note: "Rendered live in WebGL · Los Angeles",
    end: "Fin."
  }
};

/** Server entry for page content. Swap the body for a CMS or API fetch. */
export async function getSite(): Promise<Site> {
  return site;
}
