# Tanmoy Barua — cinematic portfolio

Next.js site with a small CMS. The public page reads `content/site.json`. Edit that content at `/admin`.

## Run

```bash
npm install
cp .env.example .env.local
```

Set `CMS_PASSWORD` in `.env.local`, then:

```bash
npm run dev
```

- Site: http://localhost:3000
- CMS: http://localhost:3000/admin

## Publish

On your computer, Publish writes `content/site.json` immediately.

On Vercel, add `CMS_PASSWORD` and a `GITHUB_TOKEN` that can write to `Tanmoy-Barua/portfolioty`. Publish commits the content, and Vercel redeploys the live site.

```
app/page.tsx                  public page
app/admin/page.tsx            CMS
content/site.json             the content
lib/site.ts                   content shape
components/PortfolioView.tsx  the design
lib/engine.js                 WebGL, scroll, portrait reveal
public/assets/                images
```
