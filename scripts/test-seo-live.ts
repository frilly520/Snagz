// End-to-end test of the bundled API handlers (server/api/seo.ts + sitemap.ts),
// including the live-feed refresh (Flipp, CheapShark, GamerPower, Slickdeals).
import seoHandler from '../server/api/seo';
import sitemapHandler from '../server/api/sitemap';

function mockRes() {
  const chunks: string[] = [];
  const res: any = {
    headers: {} as Record<string, string>,
    statusCode: 200,
    setHeader(k: string, v: string) { this.headers[k] = v; },
    status(code: number) { this.statusCode = code; return this; },
    send(body: string) { chunks.push(body); return this; },
    json(body: any) { chunks.push(JSON.stringify(body)); return this; },
    end(body?: string) { if (body) chunks.push(body); return this; },
    body() { return chunks.join(''); },
  };
  return res;
}

const t0 = Date.now();
const req1: any = { method: 'GET', url: '/api/seo?seoPath=/deals/cvs', query: { seoPath: '/deals/cvs' } };
const res1 = mockRes();
await seoHandler(req1, res1);
const html1 = res1.body();
console.log(`/deals/cvs via handler: status=${res1.statusCode} cards=${(html1.match(/data-deal-card/g) || []).length} bytes=${html1.length} ms=${Date.now() - t0}`);
console.log(`  has Colgate $1.00: ${html1.includes('$1.00')}, has SALE PRICE ONLY: ${html1.includes('SALE PRICE ONLY')}, has stack unverified: ${html1.toLowerCase().includes('stack unverified')}`);

const req2: any = { method: 'GET', url: '/api/sitemap', query: {} };
const res2 = mockRes();
await sitemapHandler(req2, res2);
const xml = res2.body();
console.log(`/sitemap.xml via handler: status=${res2.statusCode} urls=${(xml.match(/<loc>/g) || []).length} bytes=${xml.length}`);

const req3: any = { method: 'GET', url: '/api/seo?seoPath=/free-money', query: { seoPath: '/free-money' } };
const res3 = mockRes();
await seoHandler(req3, res3);
console.log(`/free-money via handler: status=${res3.statusCode} bytes=${res3.body().length} has5links=${['ALDAYB4','member542408592547','tzbfgwy','70628182','8MXB5R'].every((s) => res3.body().includes(s))}`);

const req4: any = { method: 'GET', url: '/api/seo?seoPath=/deals/week/2026-11-29', query: { seoPath: '/deals/week/2026-11-29' } };
const res4 = mockRes();
await seoHandler(req4, res4);
console.log(`/deals/week/2026-11-29 via handler: status=${res4.statusCode} cards=${(res4.body().match(/data-deal-card/g) || []).length}`);
