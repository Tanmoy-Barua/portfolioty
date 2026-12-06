# Tanmoy Barua — cinematic portfolio

Next.js app. The page is rendered from `lib/site.ts`.

## Layout

```
app/page.tsx                  home route
app/layout.tsx                fonts, theme, metadata
app/globals.css               visual system
components/PortfolioView.tsx  page sections
lib/site.ts                   content  ← edit this
lib/engine.js                 WebGL background, scroll, portrait reveal
public/assets/                photos and project images
```

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Content

`getSite()` in `lib/site.ts` is what the server renders. It returns the local content object today. Replace that function with a fetch when the copy, projects, or jobs come from an API. The page and the scroll engine already take that object.
