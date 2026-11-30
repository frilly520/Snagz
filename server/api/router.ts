// Vercel Serverless Function: THE ONLY api function (Hobby plan limit).
//
// Why one function: Vercel Hobby allows 12 serverless functions per
// deployment. Snagz had 13 files under api/ (12 .js + api/retailerapi/
// lookup.ts), so the 2026-11-30 deploy failed with "no more than serverless
// functions can be added to a deployment on the hobby plan". The user has
// $0 and will not pay for Pro, so everything is consolidated here into a
// single api/index.js. That leaves 11 function slots free — headroom kept
// deliberately for a future AI-assistant function (added only after the
// site deploys live, not before).
//
// Dispatch:
//   ?seoPath=/deals...        -> server/api/seo.ts (server-rendered SEO pages)
//   ?route=sitemap            -> server/api/sitemap.ts (/sitemap.xml)
//   /api/subscribe (POST)     -> server/api/subscribe.ts (Mailchimp)
//   /api/health               -> server/api/health.ts
//   everything else /api/*    -> server/api/[...path].ts (catch-all: fast
//                                paths for alerts/price-finder/admin + the
//                                Express app, which mounts every SPA route
//                                including /api/deals, /api/stores,
//                                /api/retailerapi/lookup, /api/penny, ...)
// Vercel rewrites (vercel.json) send every /api/* path and every SEO page
// here as /api/index?path=... / ?seoPath=... / ?route=sitemap.

import seoHandler from './seo';
import sitemapHandler from './sitemap';
import subscribeHandler from './subscribe';
import healthHandler from './health';
import catchAllHandler from './[...path]';

const SEO_PAGE_PATHS = [
  '/deals',
  '/free-money',
  '/freebies',
  '/best-deals',
  '/ankeny',
  '/free-food',
  '/my-list',
];

function firstParam(value: unknown): string {
  if (Array.isArray(value)) return value.length ? String(value[0]) : '';
  return value === undefined || value === null ? '' : String(value);
}

function sendJson404(res: any, path: string) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(404).json({ error: 'Not found', path });
  }
  res.statusCode = 404;
  return res.end(JSON.stringify({ error: 'Not found', path }));
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With, x-matched-path');
    res.statusCode = 200;
    return res.end();
  }

  try {
    // Normalise the query from the URL so every downstream handler sees the
    // same req.query Vercel provides (Vercel parses it; a plain Node req
    // does not). Merge Vercel's req.query first, URL params win on clash.
    const rawUrl = req.url || '/';
    const parsed = new URL(
      rawUrl.startsWith('http') ? rawUrl : `http://localhost${rawUrl.startsWith('/') ? rawUrl : '/' + rawUrl}`
    );
    const query: Record<string, any> = { ...(req.query || {}) };
    parsed.searchParams.forEach((value, key) => {
      query[key] = value;
    });
    req.query = query;

    const pathname = parsed.pathname.replace(/\/$/, '') || '/';
    const seoPath = firstParam(query.seoPath);
    const route = firstParam(query.route);
    const pathParam = firstParam(query.path);

    // 1. SEO pages — rewrite carries ?seoPath=<original path>.
    if (seoPath) {
      return seoHandler(req, res);
    }
    // Direct (unrewritten) SEO page paths, e.g. local dev / curl.
    if (SEO_PAGE_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
      req.query.seoPath = pathname;
      return seoHandler(req, res);
    }

    // 2. Sitemap — rewrite carries ?route=sitemap, or direct /sitemap.xml.
    if (route === 'sitemap' || pathname === '/sitemap.xml' || pathname === '/api/sitemap' || pathParam === 'sitemap') {
      return sitemapHandler(req, res);
    }

    // 3. Mailchimp signup.
    if (pathname === '/api/subscribe' || pathParam === 'subscribe') {
      return subscribeHandler(req, res);
    }

    // 4. Health.
    if (pathname === '/api/health' || pathname === '/health' || pathParam === 'health') {
      return healthHandler(req, res);
    }

    // 5. Everything else under /api/* goes to the catch-all, which has the
    // fast paths (alerts, price-finder, admin pipeline trigger/status) and
    // otherwise hands the request to the Express app. Unknown non-API paths
    // reaching here are a config error, not an API route.
    if (pathname.startsWith('/api') || pathname === '/api/index' || pathParam) {
      return catchAllHandler(req, res);
    }

    return sendJson404(res, pathname);
  } catch (err: any) {
    console.error('[Vercel API router] Error:', err);
    res.statusCode = 500;
    return res.end(JSON.stringify({ error: err?.message || 'Internal error' }));
  }
}
