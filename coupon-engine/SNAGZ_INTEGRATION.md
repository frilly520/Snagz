# Snagz integration — coupon engine

Added 2026-12-07. This folder is the coupon engine (Python scrapers +
parsers + stack builder; see `SKILL.md`). It feeds the Snagz app through
one committed data file:

```
coupon-engine (GitHub Actions, hourly)
  -> run_pipeline.py --zip 50023        (scrape + normalize + stack)
  -> export_snagz.py                     (engine schema -> Snagz format)
  -> data/engine-deals.json              (committed back to this repo)
  -> Vercel redeploy (triggered by the commit)
```

## Files

| Path | Role |
|---|---|
| `coupon-engine/` | The engine (this folder). `run_pipeline.py` scrapes; `export_snagz.py` converts. |
| `data/engine-deals.json` | Engine deals in the exact envelope/field format of `data/deals-snapshot.json` (`generatedAt`, `generator`, `counts`, `deals`, `promoCodes`). Every deal is source-labeled `Coupon Engine · <source>` in `sourceName` and `verification.source`. |
| `.github/workflows/coupon-engine.yml` | Hourly schedule (`7 * * * *`) + manual dispatch. Installs deps, runs the engine, commits `data/engine-deals.json` with the built-in `GITHUB_TOKEN`. **Setup:** the workflow ships as `coupon-engine/github-workflow-coupon-engine.yml` because the connector's GitHub App lacks the `workflows` permission to create files under `.github/workflows/` (GitHub returns 403 for any integration without it). Copy it into place once — web UI "Add file → Create new file" at path `.github/workflows/coupon-engine.yml`, paste, commit — and the schedule + Run button go live. |

## Cost / free tier

- This repo is **public** → GitHub Actions minutes are free and
  unlimited; an hourly run fits trivially.
- No secrets are needed (the engine scrapes public sources only;
  `BACKEND_API_KEY` in the workflow is a throwaway local value for the
  engine's own API module, never exposed).
- Each hourly commit triggers one Vercel deployment (~24/day), which
  also re-runs the app's own build-time snapshot generator.

## The one remaining wiring step (app display)

`data/engine-deals.json` is committed and deployed, but the app server
does not load it yet: `server/db.ts` loads only
`data/deals-snapshot.json` in `loadSnapshotBaseline()`. The minimal,
safe change — deliberately NOT bundled into the automated commits, so it
can be reviewed on its own — is to load the engine file as a second
baseline in the same place, with the same rules the snapshot loader
already applies (drop deals whose real expiry has passed, keep dateless
deals, dedupe by `id`):

```ts
// server/db.ts, next to the existing dealsSnapshot import:
import engineDeals from '../data/engine-deals.json';

// inside loadSnapshotBaseline(), after the snapshot deals are loaded:
try {
  const extra = (engineDeals as any)?.deals;
  if (Array.isArray(extra)) {
    for (const d of extra) {
      if (d?.id && !this.deals.some((x: any) => x.id === d.id)) {
        this.deals.push(d);
      }
    }
  }
  const extraCodes = (engineDeals as any)?.promoCodes;
  if (Array.isArray(extraCodes)) {
    for (const c of extraCodes) {
      if (c?.code && !this.promoCodes.some(
        (x: any) => x.code === c.code && x.storeSlug === c.storeSlug)) {
        this.promoCodes.push(c);
      }
    }
  }
} catch { /* engine file is optional — never break cold start */ }
```

(Adjust field access to the exact types in `server/db.ts`; the engine
file uses the same deal/promo shapes as the snapshot, so no other code
needs to change. Engine promo codes are exported as UNVERIFIED — they
are collected from public pages/posts, never checkout-tested.)

## Relationship to the old snagz-ingestion repo

`frilly520/snagz-ingestion` was Bryce's first pipeline attempt
(Oct 2026): a Node script that fetched CheapShark game deals, normalized
them with Gemini, and wrote them to Firestore on a 6-hour Actions cron.
It never worked, for stacked reasons:

1. **`index.js` as committed is not valid JavaScript.** Every string
   literal uses curly “smart quotes” (`require(’@google/genai’)`) and
   the template literals lost their backticks
   (`throw new Error(Missing required environment variable: ${name})`).
   Node throws a SyntaxError at startup — the "Execute Pipeline Script"
   step could never have run a single line. (The file was authored
   entirely through GitHub's web editor, where pasted smart punctuation
   is a classic corruption.)
2. **Even fixed, it hard-throws without four repo secrets**
   (`GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`,
   `FIREBASE_PRIVATE_KEY`) — there is no evidence they were ever set.
3. **Even then, its output went nowhere the app reads.** It wrote to a
   Firestore `deals` collection; the Snagz server serves deals from its
   own in-memory db (seed + build-time snapshot + its own collectors).
   The only Firestore use in the app is a client-side connection test.
4. Its only source was CheapShark video-game deals (≤ $15, 15 records) —
   not coupon/store deals at all.

Its workflow (`.github/workflows/ingest.yml`) has been deleted so the
two pipelines don't compete; this hourly workflow is its replacement.
