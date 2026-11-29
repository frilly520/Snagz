# Snagz — full 42-deal audit

**Audited:** 2026-11-29, from the live API at `https://snagz.vercel.app/api/deals`
(original snapshot kept at `data/api-deals-original.json`, promo codes at
`data/api-promo-original.json`).

**Tally: CORRECT 0 · FIX 29 · PULL 13.**
**32 of 42 are EXPIRED** (expiry dates 2026-08-31 to 2026-09-30 in the API's own
`expiration` field). **10 are dateless** (`VERIFIED_ACTIVE` with no
`expirationDate` at all). **0 are correct as published.**

## Systemic errors (not one-off typos)

- **Moneymaker nets clamped to $0.** Every moneymaker's `estimatedFinalPrice`
  is $0 and `estimatedSavingsPercent` is 100%, whatever the real net is.
  A −$0.52 net and a −$2.51 net both show as "$0.00 / SAVE 100%".
- **No dates on the live site.** The API has expiry dates, but the UI showed
  only "Verified Today" / "Last verified: 1 hour ago" — relative text that
  changes every reload and proves nothing.
- **Bulk re-stamp.** The 10 dateless `VERIFIED_ACTIVE` deals share the
  identical `lastChecked` timestamp `2026-11-29T16:33:09Z`.
- **Fabricated price history.** `priceAnalysis.lowestObserved = 0` /
  `ALL_TIME_LOW` on every CVS stack, dated 2026-08-30.
- **Duplicates:** 2× Colgate, 2× Crest, 2× CoverGirl, 2× Dollar General $5-off-$25.
- **Generic links.** Most deals link to a store homepage (`cvs.com`,
  `walmart.com`, `amazon.com`), not the product page.
- **Price Finder backend is dead.** `/api/price-finder/search?q=Colgate…`
  returns `Google Search Grounding quota exceeded (429 RESOURCE_EXHAUSTED)` —
  it needs an API key / Google Cloud quota. Replaced in this rebuild with a
  local-deal + RSS search (see README).

## How to read the table

- **Claimed net** = the old site's `estimatedFinalPrice` (clamped to $0 for
  moneymakers — that clamping is itself an error).
- **Correct net** = sale total − coupons − rewards − cashback, recomputed
  from the deal's own description. Negative = moneymaker (you are paid).
- **FIX** = the math is mostly right but the deal is expired, dateless, or
  has a small error. It returns to the live feed only after re-verification
  for a current week, with real dates.
- **PULL** = fundamentally misleading as published (wrong price, invalid
  terms, hidden spend, or duplicate). Do not republish without a full re-check.

## The table — all 42

| # | Deal id | Store | Claimed net | Correct net | Verdict |
|---|---------|-------|-------------|-------------|---------|
| 1 | `deal-free-national-park` | National Park Service | $0.00 | n/a — no fee-free day on 2026-11-29 (last was Nov 11); saving on a fee-free day is $35, not $100 | **PULL** — remove from "Best Snags Today". Expired 2026-09-01 in the API. Fee-free dates are a planning list, not a today deal. |
| 2 | `kcl-cvs-colgate-moneymaker` | CVS | $0.00 (clamped) | −$0.02 on its own numbers ($7.98−$4−$4); real Nov 29–Dec 5 deal is **$1.00** ($8−$2−$5 ECB) | **PULL** — superseded by the corrected Colgate deal in `data/deals.json`. $3.99 ea / $4 coupon / $4 ECB all wrong. |
| 3 | `kcl-walmart-airwick-moneymaker` | Walmart | $0.00 (clamped) | −$0.52 on its own numbers ($3.98−$2−$2.50); at today's price $7.48 it is **$2.98** if the stack still holds — stack unverified | **PULL** — $3.98 is a Jan 2026 / May 2025 price. Walmart now lists the 2-count at $7.48. |
| 4 | `deal-cvs-crest-moneymaker` | CVS | $0.00 (clamped) | −$2.51 on its own numbers ($1.99−$3−$1.50), but the $3 ECB is a **buy-2** offer, so a single tube cannot earn it | **PULL** — headline ($0.49 moneymaker), card ($0.00) and modal math (−$2.51) contradict each other three ways. |
| 5 | `deal-cvs-covergirl-moneymaker` | CVS | $0.00 (clamped) | **−$1.02** ($6.98 pay − $6 ECB − $2 Ibotta) — math correct | **FIX** — expired 2026-09-05. Re-verify for a current week before republishing. |
| 6 | `deal-cvs-colgate-optic-white-stack` | CVS | $0.00 (clamped) | −$0.02 on its own numbers ($8.98−$4−$5) — arithmetic correct, coupon wrong for Nov 29 week ($2, not $4) | **PULL** — duplicate of Colgate #2, expired 2026-09-05. |
| 7 | `kcl-walgreens-crest-moneymaker` | Walgreens | $0.00 | **$0.00** ($8−$4 coupon = $4 pay − $4 Register Rewards) — math correct | **PULL** — dateless (no expiry, no limit, no RR terms in the data) and a duplicate Crest listing. Re-verify from scratch or leave out. |
| 8 | `kcl-target-covergirl-moneymaker` | Target | $0.00 (clamped) | **−$0.01** ($4.49−$3 = $1.49 pay − $1.50 Ibotta) — math correct | **FIX** — dateless. Needs a real expiry and Ibotta verification before publishing. |
| 9 | `deal-macbook-air-m3` | Best Buy | $799.00 | $899 sale; $799 implies a $100 code that is never named | **FIX** — expired 2026-09-03. Name the code or drop the $799 final price. |
| 10 | `deal-aldi-fresh-berries-weekly` | ALDI | $1.49 | Strawberries $1.49 correct; blueberries are $1.89 — the card conflates two prices | **FIX** — expired 2026-09-05. Split into two prices. |
| 11 | `deal-dominos-50-off` | Domino's | $10.99 | ~$11.00 (50% off $21.99) — correct, but no coupon code shown | **FIX** — expired 2026-08-31. Add the code or remove. |
| 12 | `deal-kroger-fresh-chicken-weekly` | Kroger | $5.67 | **$5.67** (3 lb × $1.89/lb) — correct | **FIX** — expired 2026-09-05. Weekly produce only. |
| 13 | `deal-dollargeneral-saturday-5off25` | Dollar General | $15.00 | **$20.00** ($25−$5) — claimed $15 is wrong; $15 would need another $5 off | **PULL** — duplicate of the DG scenario (#30) plus a math conflict. Keep the scenario version only. |
| 14 | `kcl-target-tide-laundry-stack` | Target | $22.96 | **$26.96** on stated layers ($51.96−$3−$3 coupons−$15 gift card−$4 Ibotta) — claimed net is $4.00 short; "$5.74 per large item" is unexplained | **FIX** — dateless. Recompute from the current circular before publishing. |
| 15 | `deal-cvs-loreal-elvive-free` | CVS | $0.00 | **$0.00** ($9−$3−$2 = $4 pay − $4 ECB) — math correct | **FIX** — expired 2026-09-05. |
| 16 | `deal-cvs-garnier-fructis-stack` | CVS | $3.00 | **$3.00** ($8−$3 = $5 pay − $2 ECB), $1.50 each — correct | **FIX** — expired 2026-09-05. |
| 17 | `deal-cvs-spend-30-get-10-laundry` | CVS | $16.47 | **$16.47** ($32.97−$6.50 = $26.47 pay − $10 ECB) — correct | **FIX** — expired 2026-09-05. |
| 18 | `deal-cvs-scott-paper-towels-spend20` | CVS | $13.98 | **$13.98** ($20.98−$2 = $18.98 pay − $5 ECB), $6.99 each — correct | **FIX** — expired 2026-09-05. |
| 19 | `deal-cvs-naturemade-bogo-free` | CVS | $13.99 | **$13.99** ($16.99−$3 coupon) — correct, but per-unit is **$7.00**, not $6.99 ($13.99 ÷ 2) | **FIX** — expired 2026-09-05; fix the per-unit rounding. |
| 20 | `deal-cvs-neutrogena-hydroboost` | CVS | $9.99 | **$9.99** ($19.99−$3−$2 = $14.99 pay − $5 ECB) — correct | **FIX** — expired 2026-09-05. |
| 21 | `deal-cvs-hallmark-cards-free` | CVS | $0.00 | **$0.00** ($6−$3 = $3 pay − $3 ECB) — correct | **FIX** — expired 2026-09-05. |
| 22 | `deal-cvs-health-ibuprofen-bogo50` | CVS | $9.98 | **$9.98** ($7.99+$3.99 = $11.98 − $2), $4.99 each — correct | **FIX** — expired 2026-09-05. |
| 23 | `deal-cvs-general-mills-cereal` | CVS | $2.48 | **$2.48** ($3.98−$1 = $2.98 pay − $0.50 Ibotta), $1.24 each — correct | **FIX** — expired 2026-09-05. |
| 24 | `deal-cvs-seasonal-clearance-suncare` | CVS | $1.74 | **$1.74** ($3.24−$1.50) — correct | **FIX** — expired 2026-09-05; seasonal clearance, store-dependent. |
| 25 | `deal-walgreens-weekly-paper-towels` | Walgreens | $2.74 | **$2.74** ($3.99−$1.25) — correct for towels; title adds bath tissue the math never covers | **FIX** — expired 2026-09-05. Clarify what the $2.74 buys. |
| 26 | `deal-homedepot-milwaukee-m18-bundle` | Home Depot | $299.00 | $299 sale price correct, but original price conflicts: **$399** in the description vs **$548** in the data | **FIX** — expired 2026-09-08. Fix the original price before claiming a saving. |
| 27 | `koupons-amazon-sonic-toothbrush` | Amazon | $14.99 | **$19.99** sequential: $49.99 × 0.8 = $39.99, × 0.5 = $19.99. $14.99 wrongly adds 20%+50% on the original | **PULL** — dateless, "while supplies last", no product link (generic amazon.com). |
| 28 | `deal-55-inch-tv-drop` | Best Buy | $299.00 | $349 sale; $299 implies a $50 code that is never named | **FIX** — expired 2026-09-02. Name the code or drop the $299 final. |
| 29 | `deal-costco-kirkland-paper-towels` | Costco | $19.99 | **$19.99** ($23.49−$3.50) — correct | **FIX** — expired 2026-09-27. |
| 30 | `kcl-dg-saturday-5off25-scenario` | Dollar General | $14.20 | **$14.20** ($25.50−$5 DG−$2 Gain−$3.30 Febreze−$1 Scott) — correct | **FIX** — dateless, Saturday-only. Needs a real Saturday date before publishing. |
| 31 | `koupons-amazon-cervical-pillow` | Amazon | $15.99 | $39.99 × 0.4 = $16.00 (60% off code) — $15.99 is rounding, acceptable | **PULL** — dateless, no product link (generic amazon.com), third-party code unverified. |
| 32 | `deal-walmart-tide-cash-back` | Walmart | $17.44 | **$17.44** ($21.44−$4 Walmart Cash) — correct | **FIX** — expired 2026-09-12. |
| 33 | `deal-walmart-greatvalue-grocery-bundle` | Walmart | $8.74 | Items listed add to $5.94 ($2.12+$2.84+$0.98), not $8.74 — bundle contents incomplete | **FIX** — expired 2026-09-30. List every item or drop the bundle total. |
| 34 | `deal-nike-airmax-90` | Nike | $83.00 | ~$83.10 ($130 × 0.8 = $104, × 0.85 = $88.40, −6% cashback) — close, but the code `AIR25EXTRA` is **15% off, not 25%** | **FIX** — expired 2026-09-04. Fix the code name. |
| 35 | `kcl-target-huggies-diapers-stack` | Target | $35.98 | **$35.98** ($56.98−$3 = $53.98 pay − $15 gift card − $3 Ibotta), $17.99 each — correct | **FIX** — dateless. Needs a real expiry before publishing. |
| 36 | `kcl-cvs-dove-bodywash-stack` | CVS | $6.23 | **$6.23** ($14.23−$4 = $10.23 pay − $2 ECB − $2 Ibotta) — correct, but per-unit is **$3.12**, not $3.11 ($6.23 ÷ 2) | **FIX** — dateless; fix the per-unit rounding, add expiry. |
| 37 | `deal-wireless-headphones-best-deal` | Best Buy | $151.00 | $179−$20 code = $159, −4.5% cashback ≈ $151.84 — code is `SONIC20` = **$20 off, not 20%** (20% would be $143.20 after cashback) | **FIX** — expired 2026-09-03. Fix the code description and the $151.00 rounding. |
| 38 | `deal-autozone-mobil1-oil-bundle` | AutoZone | $36.99 | **$36.99** vs $54.99 — correct as stated | **FIX** — expired 2026-09-22. |
| 39 | `deal-sephora-free-samples` | Sephora | $0.00 | **Not $0** — free bag only with a **$45+ order** | **PULL** — "FREE_WITH_PURCHASE" mislabelled as $0 free. |
| 40 | `deal-iowa-local-grocery` | Hy-Vee / regional | $14.00 | BOGO beef $14 correct as a price, but the link points to **target.com** — wrong store entirely; no location, product, or date | **PULL** — wrong link, no specifics, expired 2026-09-02. |
| 41 | `deal-unverified-vintage-audio` | Amazon | $79.60 | 60% off $199 = $79.60 arithmetic, but the API itself flags it: 9 failure reports, verification 32+ hours old, confidence 61 | **PULL** — expired 2026-08-31, code reported rejected. |
| 42 | `deal-carrier-free-iphone` | Apple / Verizon | $0.00 | **Not $0** — trade-in + unlimited plan required; minimum commitment ≈ **$2,160** (24 months × ~$90) before the "free" phone | **PULL** — hidden spend. A carrier contract is not a $0 deal. |

## Promo codes (old API, 5 codes)

Kept in this rebuild at `data/promo-codes.json` with real expiries and
first-time-only terms flagged — but **not live-tested at checkout**.
Snagz does not do live checkout testing (see How We Verify in the footer).

| Code | Store | Offer | Expires | Terms |
|------|-------|-------|---------|-------|
| WOWFRESH | Walmart | $10 off $50+ | 2026-12-31 | First-time online grocery customers, first 3 orders |
| APP10 | Amazon | $10 off $25+ | **2026-11-30 — URGENT** | First in-app order only |
| MYLOWES10 | Lowe's | $10 off $50+ | 2026-12-31 | New MyLowe's Rewards members only |
| FREESHIP | Sephora | Free standard shipping | 2026-12-31 | Beauty Insider member (free to register) |
| WELCOME | Chewy | $20 off $49+ | 2026-12-31 | First-time customers, one use per household |

The old UI showed different codes (Walmart "—", Kohl's "AND" instead of
SHOP40, Best Buy / Nike / Target codes not in the API at all). Those UI-only
codes were dropped — a code that is not in the data file does not exist.

## What the live feed contains now

- `data/deals.json` — **1 deal**: the corrected Colgate deal (Nov 29–Dec 5,
  2026), validated by `scripts/validate_deals.py`.
- `data/promo-codes.json` — the 5 codes above.
- `data/live-deals.json` — **65 items** fetched 2026-11-29 by
  `scripts/fetch_rss.py` from Slickdeals (frontpage + coupons search),
  Hip2Save, Southern Savers, and OzBargain (AU). RSS items are community/blog
  posts, not math-checked deals — the site labels them as such and links out
  to the source page.

A FIX deal returns to the live feed only after re-verification for a current
week, with a real start date, end date, coupon expiry, reward expiry, limit,
store, and source link — and only if it passes the validator.
