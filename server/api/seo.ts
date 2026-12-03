// Vercel Serverless Function: SEO pages (/deals, /deals/:store, /deals/week/:week,
// /deals/:store/:id, /free-money, /freebies, /best-deals, /ankeny, /free-food, /my-list).
// Reached only through server/api/router.ts (the single api/index.js
// function — Hobby plan allows 12 functions, Snagz had 13). Vercel rewrites
// send those paths here as /api/index?seoPath=<original path>.
// The handler renders full server-side HTML (see server/seo.ts) — no SPA shell,
// no <div id="root"> — so Google can read the deals.

import { renderSeoRoute } from '../seo';
import { feedManager } from '../collectors/feedManager';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function refreshFeeds(): Promise<void> {
  // First hit in a fresh instance: collect the live feeds (Flipp weekly ads,
  // CheapShark, GamerPower, Slickdeals) so SEO pages include them. Cap the
  // wait at 8s — if a feed is slow, render from the seed + CVS data we
  // already have rather than timing out the request.
  try {
    await Promise.race([
      feedManager.runIngestion().catch(() => null),
      sleep(8000),
    ]);
  } catch {
    // Feeds are best-effort; the pages must render without them.
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const rawUrl = req.url || '';
    const parsed = new URL(
      rawUrl.startsWith('http') ? rawUrl : `http://localhost${rawUrl.startsWith('/') ? rawUrl : '/' + rawUrl}`
    );
    const seoPath =
      (req.query && req.query.seoPath ? String(Array.isArray(req.query.seoPath) ? req.query.seoPath[0] : req.query.seoPath) : '') ||
      parsed.searchParams.get('seoPath') ||
      parsed.pathname;

    await refreshFeeds();

    const result = await renderSeoRoute(seoPath, parsed.searchParams);
    if (result.redirect) {
      res.setHeader('Location', result.redirect);
      res.statusCode = 301;
      return res.end();
    }
    res.statusCode = result.status;
    if (typeof res.status === 'function' && typeof res.send === 'function') {
      return res.status(result.status).send(result.html);
    }
    return res.end(result.html);
  } catch (err: any) {
    console.error('[Vercel API] Error in /api/seo:', err);
    res.statusCode = 500;
    return res.end('<h1>Something went wrong</h1><p><a href="/deals">Browse live deals</a></p>');
  }
}
