# Coupon Engine — Agent Blueprint & API Contract

Production coupon / promo-code / rebate / reward-stacking backend.
Pulls deals from retailer-direct endpoints, rebate apps, aggregator blogs,
promo-code sites, and weekly circulars; normalizes them into one schema;
computes single-transaction stacks and multi-transaction "Rolling Rewards"
plans; serves everything over a FastAPI REST API and pushes results to the
user's web app via a signed webhook.

**Project root:** `~/workspace/coupon-engine` in this runtime.
(The spec's `/content/drive/MyDrive/coupon-engine` is a Colab path and does
not exist here — sync this folder to Drive if you want it there.)

## Run it

```bash
cd ~/workspace/coupon-engine
cp .env.example .env        # set BACKEND_API_KEY at minimum
.venv/bin/python run_pipeline.py --zip 50023            # full scrape cycle
.venv/bin/python run_pipeline.py --zip 50023 --sources slickdeals,checkout51
.venv/bin/uvicorn backend.api:app --host 0.0.0.0 --port 8791
.venv/bin/python tests/test_parsers.py                  # parser unit tests
```

Cron example (every 6 hours): `0 */6 * * * cd ~/workspace/coupon-engine && .venv/bin/python run_pipeline.py --zip 50023`

## Layout

| Path | Role |
|---|---|
| `schema.py` | Pydantic v2 models: `CouponDeal`, `StackedScenario`, `RollingTransactionPlan` |
| `scrapers/base.py` | `SmartFetcher` (curl_cffi Chrome impersonation, backoff, rate limit, RSS) + Playwright XHR capture helper |
| `scrapers/retail_direct.py` | CVS, Walgreens, Target Circle, Walmart |
| `scrapers/rebate_apps.py` | Ibotta, Fetch, Shopkick, Checkout 51 + aggregator rebate scan |
| `scrapers/aggregators.py` | Krazy Coupon Lady, Hip2Save, Free Stuff Finder, Slickdeals |
| `scrapers/promo_codes.py` | RetailMeNot merchant pages + cashback rates |
| `scrapers/circulars.py` | Flipp flyerkit publications/items by ZIP |
| `parsers/fine_print.py` | Regex math parser: $X off Y, Spend $X Get $Y, BOGO, codes, exclusions |
| `parsers/normalizer.py` | Brand extraction, canonicalization, category tagging, dedupe, fuzzy product linking (rapidfuzz ≥ 85) |
| `parsers/stacker.py` | Stack builder + rolling-plan optimizer |
| `backend/storage.py` | Async SQLite (`output/deals.db`); Postgres via `DATABASE_URL` (requires asyncpg, not stubbed silently) |
| `backend/webhook.py` | HMAC-signed webhook dispatch (no-op + log when URL unset) |
| `backend/api.py` | FastAPI service |
| `run_pipeline.py` | CLI runner / scrape orchestrator (also used by the API job endpoint) |
| `output/` | `deals.db`, `deals.json`, `stacks.json`, `rolling_plans.json` |

## Schema essentials

`CouponDeal.deal_id` = SHA-256 of `store|canonical_product|deal_type|discount_value|expires_at`
(discount_value = off_amount if set else off_percent). `zip_code` defaults to
`50023`; online promo codes use `NATIONWIDE`. `is_moneymaker` is computed:
`reward_earned > out_of_pocket_cost` (and reward > 0).

Deal types: `manufacturer_coupon`, `store_coupon`, `promo_code`,
`rebate_cashback`, `weekly_ad_sale`, `reward_threshold`, `glitch_price_drop`.
Categories: `personal_care`, `household`, `food_grocery`, `baby`,
`health_pharmacy`, `electronics`, `apparel`, `other`.

## API contract

Auth: header `X-API-Key: $BACKEND_API_KEY` on all `/api/v1/*` routes.
`/health` is open. CORS enabled for all origins.

| Endpoint | Params | Returns |
|---|---|---|
| `GET /health` | — | status, active deal count, per-source counts, last scrape time |
| `GET /api/v1/deals` | `zip_code, store, brand, category, deal_type, exclude_category, source, moneymaker_only, max_oop, q, limit, offset` | `{count, deals[]}` |
| `GET /api/v1/promo-codes` | `merchant, limit, offset` | `{count, promo_codes[]}` (deal_type=promo_code) |
| `GET /api/v1/stacks` | `zip_code, store, max_oop, preferred_brands (csv), exclude_categories (csv), limit` | ranked `StackedScenario[]`, best net cost first |
| `GET /api/v1/rolling-plans` | `store, max_budget_oop, preferred_brands, exclude_categories, zip_code, limit` | `RollingTransactionPlan[]` |
| `POST /api/v1/jobs/scrape` | JSON `{zip_code, sources[]?}` | `{job_id, status:"running"}` immediately; webhook fires on completion |
| `GET /api/v1/jobs/{job_id}` | — | status + per-source counts + errors |

Webhook: POSTs `{event, deals, stacks, rolling_plans}` to
`WEBAPP_WEBHOOK_URL` with `X-API-Key` and `X-Webhook-Signature`
(HMAC-SHA256 of body, key = BACKEND_API_KEY).

## Source reality (verified 2026-12-07 from this runtime)

| Source | Status | Why |
|---|---|---|
| checkout51 | ✅ live (41 offers) | Public offers page server-renders offer cards (`span.offer-name` / `span.cash-back-amount`) |
| hip2save | ✅ live (40) | WordPress wp-json |
| free_stuff_finder | ✅ live (40) | WordPress wp-json |
| slickdeals | ✅ live (25) | Front-page RSS |
| krazy_coupon_lady | ✅ live (updated 2026-12-07) | wp-json/RSS are dead (site left WordPress; /feed/ redirects to homepage), BUT deal posts are dated URLs (/YYYY/MM/DD/slug) linked from the homepage + store hub pages — `_kcl_site_posts` scrapes those anchors (headline = deal math). Fallback chain: wp-json -> RSS -> site posts |
| cvs_direct / walgreens_direct | ❌ 0 | Refined 2026-12-07: the public weekly-ad/offers PAGES return 200 HTML shells from this egress (CVS weeklyad JSP 1.3MB, Walgreens offers 1.4MB), but the offer payloads load via XHR services that hang/are login-gated (CVS coupon-center returns 503; Walgreens page state shows couponData:{} — data is fetched client-side from swan-services, which does not answer here). Playwright cannot help in this runtime: Chromium cannot traverse the egress proxy (CONNECT tunnel failures) |
| target_circle | ❌ 0 | Circle API needs signed-in session/API key; the public /weekly-ad page is a 200 shell with no offer payload |
| walmart_cash | ❌ 0 | Walmart blocks datacenter traffic ("Robot or human?" captcha page; weekly-ads page times out); no public coupon feed |
| ibotta / fetch / shopkick | ❌ 0 direct (confirmed 2026-12-07) | No public catalog exists: ibotta.com/rebates is a 5.5KB app shell, fetchrewards.com is a marketing homepage, shopkick.com is a redirect stub. App offers surface via the aggregator scan (now incl. KCL site posts) when blogs post them |
| retailmenot | ❌ 0 | Cloudflare "Just a moment" 403 verified 2026-12-07 with Chrome TLS impersonation, and via a reader proxy (their edge 403s the target too). Promo codes still arrive via aggregator posts tagged promo_code |
| flipp_circular | ❌ 0 (token-supported) | flyerkit requires an `access_token`; verified 2026-12-07 that flipp.com's homepage HTML + __NEXT_DATA__ publish NO token (it is only in the live app's runtime requests). Set `FLIPP_ACCESS_TOKEN` in .env (captured from a real browser session) and circulars.py will send it. Endpoints 404 without a valid token from this egress |

Every scraper fails soft: log the reason, return `[]`. **Never fabricate
deals, codes, or counts.**

## Self-healing / maintenance rules

1. A source returning 0 is a signal, not a bug to hide: check the run log
   (`output/run_log.txt`) for the fetcher warning first — timeout vs 403 vs
   parse-empty have different fixes.
2. Aggregator parsers depend on WordPress wp-json (`_fields=title,excerpt,link`).
   If a blog disables wp-json, the code falls back to its RSS feed automatically.
3. Checkout 51 parsing keys off `span.offer-name` / `span.cash-back-amount`;
   if C51 redesigns, re-inspect the public page HTML for the new card classes
   and update `scrapers/rebate_apps.py::scrape_checkout51`. Zero-amount
   placeholder cards must stay filtered out.
4. RetailMeNot/CVS/Walgreens timeouts are IP reputation, not code: set
   `PROXY_URL` in `.env` to a residential proxy to revive them.
5. Flipp revival path: capture the `access_token` flipp.com's frontend uses
   (browser dev tools → flyerkit request) and set `FLIPP_ACCESS_TOKEN` in
   `.env` — `scrapers/circulars.py` already sends it on every flyerkit
   call. The token is NOT in flipp.com's page HTML/config (verified
   2026-12-07), so it cannot be fetched anonymously.
6. Tune scrape cost with `SCRAPE_TIMEOUT_SECONDS` / `SCRAPE_MAX_RETRIES` /
   `SCRAPE_MIN_INTERVAL_SECONDS` in `.env`. Walled sources burn
   timeout × retries each — keep retries ≤ 3.
7. After any parser change, run `tests/test_parsers.py` (fine-print math,
   normalizer grouping/dedupe, stacker moneymaker case) before a live run.
8. Stacks need a priced anchor (weekly_ad_sale or reward_threshold) or 2+
   savings components; rolling plans need 2+ stacks at one store with a
   reward earner first. Zero plans on a given day is a data outcome, not an
   error — check `stacks.json` reward totals before debugging the optimizer.
9. Storage: expired deals are auto-deactivated each cycle
   (`storage.expire_deals`). To rebuild clean, delete `output/deals.db` and
   re-run the pipeline.
10. Postgres: set `DATABASE_URL` only after installing asyncpg and
    implementing the pool in `backend/storage.py::PostgresStorage` — it
    raises loudly until then, by design.
