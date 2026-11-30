// Vercel Serverless Function: GET /sitemap.xml
// Reached only through server/api/router.ts (the single api/index.js
// function — Hobby plan allows 12 functions, Snagz had 13). Vercel rewrites
// /sitemap.xml to /api/index?route=sitemap. Lists every SEO page:
// the hubs, each store, each ad week, and every deal with a real future
// expiry. /my-list is excluded (noindex, personal page).

import { renderSitemapXml } from '../seo';
import { feedManager } from '../collectors/feedManager';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=3600');
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    // Same best-effort feed refresh as the SEO pages, capped at 8s.
    try {
      await Promise.race([
        feedManager.runIngestion().catch(() => null),
        sleep(8000),
      ]);
    } catch {
      // Render the sitemap from seed + CVS data if feeds fail.
    }
    const xml = renderSitemapXml();
    res.statusCode = 200;
    if (typeof res.status === 'function' && typeof res.send === 'function') {
      return res.status(200).send(xml);
    }
    return res.end(xml);
  } catch (err: any) {
    console.error('[Vercel API] Error in /api/sitemap:', err);
    res.statusCode = 500;
    return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
  }
}
