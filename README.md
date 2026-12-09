# Tanmoy Barua — cinematic portfolio

Next.js site with a small CMS on the Firebase Spark plan. The public page and `/admin` read site content from Cloud Firestore. Edit that content at `/admin`. New image uploads are stored in Firestore too. No billing account and no Firebase Storage bucket.

`content/site.json` is only the seed. The first read copies it into Firestore when that document is empty. After that, Firestore is the live store. Saving does not use GitHub.

## Run

```bash
npm install
cp .env.example .env.local
```

Set these in `.env.local` (or `.env`). Do not commit them.

| Name | Purpose |
| --- | --- |
| `CMS_PASSWORD` | Password for `/admin`. Use a long random phrase. |
| `CMS_SECRET` | Optional. Signs the admin session. When unset, the CMS password is the signing key. |
| `FIREBASE_PROJECT_ID` | Firebase project id |
| `FIREBASE_CLIENT_EMAIL` | Service account email |
| `FIREBASE_PRIVATE_KEY` | Service account private key. Keep the `\n` escapes on one line. |
| `FIREBASE_FIRESTORE_DATABASE` | Named Firestore database. This project uses `portfolio`. |

```bash
npm run dev
```

- Site: http://localhost:3000
- CMS: http://localhost:3000/admin

On Vercel, set the same names for Production. `GITHUB_TOKEN` is not used.

Uploaded images have to be 1 MB or smaller because a Firestore document cannot be larger than 1 MB. Images already in `public/assets/` stay there.

```
app/page.tsx                  public page
app/admin/page.tsx            CMS
app/api/media/[name]/route.ts uploaded images
content/site.json             seed content, not the live store
lib/site.ts                   content shape and Firestore read
lib/cms-store.ts              Firestore save and image upload
components/PortfolioView.tsx  the design
lib/engine.js                 WebGL, scroll, portrait reveal
public/assets/                images already shipped with the site
```
