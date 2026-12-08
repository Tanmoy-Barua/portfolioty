# Tanmoy Barua — cinematic portfolio

Next.js site with a small CMS. The public page and `/admin` read site content from Cloud Firestore. Edit that content at `/admin`. New image uploads go to Firebase Storage.

`content/site.json` is only the seed. The first read copies it into Firestore when that document is empty. After that, Firestore is the live store. Saving does not use GitHub.

## Run

```bash
npm install
cp .env.example .env.local
```

Set these in `.env.local` (or `.env`). Do not commit them.

| Name | Purpose |
| --- | --- |
| `CMS_PASSWORD` | Password for `/admin` |
| `FIREBASE_PROJECT_ID` | Firebase project id |
| `FIREBASE_CLIENT_EMAIL` | Service account email |
| `FIREBASE_PRIVATE_KEY` | Service account private key. Keep the `\n` escapes on one line. |
| `FIREBASE_STORAGE_BUCKET` | Storage bucket, such as `your-project.firebasestorage.app` |
| `FIREBASE_FIRESTORE_DATABASE` | Named Firestore database. This project uses `portfolio`. |

```bash
npm run dev
```

- Site: http://localhost:3000
- CMS: http://localhost:3000/admin

On Vercel, set the same names for Production. `GITHUB_TOKEN` is not used.

Image uploads need a Firebase Storage bucket. New buckets require the Blaze plan and an open billing account. Until that bucket exists, existing images still load from `public/assets/`, and a new upload returns an error instead of writing to Git.

```
app/page.tsx                  public page
app/admin/page.tsx            CMS
content/site.json             seed content, not the live store
lib/site.ts                   content shape and Firestore read
lib/cms-store.ts              Firestore save and Storage upload
components/PortfolioView.tsx  the design
lib/engine.js                 WebGL, scroll, portrait reveal
public/assets/                images already shipped with the site
```
