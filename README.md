# Snagz — fixed rebuild

A static replacement for the old Snagz app at https://snagz.vercel.app/.

**What was wrong with the old site** — see [AUDIT.md](AUDIT.md): 42 deals
audited 2026-11-29, **0 correct as-is, FIX 29, PULL 13**. 32 of 42 were
expired (Aug 31–Sep 30, 2026), 10 had no expiry date at all, moneymaker nets
were clamped to $0, and the Price Finder backend was dead (Google Search
Grounding quota exhausted — it needs an API key).

**What this rebuild is:** a static site (`index.html` + `app.js` +
`styles.css`, no build step, no framework, no API keys, no signup).
Every math-checked deal shows its start date, end date, coupon expiry,
reward expiry, limit, store, and source link — and passes
`scripts/validate_deals.py` before it can appear in the live feed.

## Live feed right now (2026-11-29)

- **1 math-checked deal:** Colgate Optic White / Total, 2 for $8 at CVS,
  Nov 29–Dec 5, $2/2 digital (exp Dec 13), pay $6, $5 ExtraBucks (limit 1),
  **net $1.00 / $0.50 per tube — NOT a moneymaker.**
- **5 promo codes** (Walmart WOWFRESH, Amazon APP10 — expires Nov 30,
  **urgent** — Lowe's MYLOWES10, Sephora FREESHIP, Chewy WELCOME), all with
  real expiries and first-time-only terms flagged. Not live-tested at checkout.
- **65 fresh feed posts** from free RSS feeds (Slickdeals, Hip2Save, Southern
  Savers, OzBargain — Australia only), fetched 2026-11-29. Feed posts are
  **not** math-checked; the site labels them as such.

## Deploy to Vercel — 3 steps, no env vars, no keys

**Option A — drag and drop (fastest):**
1. Open https://vercel.com/new and sign in (or create a free account).
2. Drag this whole `snagz-fixed` folder onto the page (or use "Import" →
   upload). Vercel detects a static site automatically.
3. Click **Deploy**. Done — no environment variables, no API keys to set.

**Option B — git push:**
1. `git init && git add . && git commit -m "Snagz fixed rebuild"` and push
   to a new GitHub repo.
2. In Vercel: **Add New → Project → Import** that repo.
3. Leave the build settings empty (no build command, no output directory
   override — `index.html` is at the root) and click **Deploy**.

To replace the old site, deploy this project to the same Vercel project
(`snagz.vercel.app`) or set the old project's production deployment to this
code. This folder was **not** pushed anywhere — no credentials were provided.

## Refreshing the feed (optional, still free)

```bash
python3 scripts/fetch_rss.py   # re-fetches the 5 working RSS feeds -> data/live-deals.json
python3 scripts/validate_deals.py data/deals.json   # must PASS before deploying
```

Then re-deploy (drag-and-drop again, or `git push`). The RSS script uses
Python's standard library only — no pip installs, polite User-Agent, one
request per feed.

## Adding a deal

1. Add an entry to `data/deals.json` with **all** fields: `id`, `title`,
   `store`, `store_url`, `start_date`, `end_date`, `coupon_expiry`,
   `reward_expiry`, `limit`, `source`, `source_url`, `last_checked`,
   `layers` (sale / coupon / reward / cashback, each with value, limit,
   expiry), `sale_total`, `pay_at_register`, `rewards_back`, `net_total`,
   `net_per_unit`, `savings`, `original_total`, `quantity`, `unit`.
2. Run `python3 scripts/validate_deals.py data/deals.json` — it must PASS.
   Net = sale − coupons − rewards − cashback. A negative net is a moneymaker
   and is shown as-is (never clamped to $0). An expired or dateless deal fails.
3. Deploy.

## Files

| File | What it is |
|------|------------|
| `index.html` | The whole site: Deals, Free, Moneymakers, Promo Codes, Price Finder, Weekly Ads, Guides, My List |
| `app.js` | Rendering, search, filters, detail modal, calculator, My List (localStorage only) |
| `styles.css` | All styling, mobile-first |
| `data/deals.json` | Math-checked live deals (1) |
| `data/promo-codes.json` | Promo codes (5) |
| `data/live-deals.json` | RSS feed posts (65), refreshed by `scripts/fetch_rss.py` |
| `data/api-deals-original.json` | Original 42-deal API snapshot (evidence, not live data) |
| `data/api-promo-original.json` | Original promo-code API snapshot |
| `scripts/fetch_rss.py` | Free RSS fetcher (stdlib only, no key) |
| `scripts/validate_deals.py` | Math + date validator — must pass before deploy |
| `AUDIT.md` | Full 42-deal audit (FIX 29 / PULL 13) |
| `research/` | Koupon.ai / Krazy Coupon Lady benchmarks, free-source test results |
