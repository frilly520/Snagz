// Local test for the single-function router (server/api/router.ts):
// spins up a real Node http server wrapping the router, the way Vercel
// invokes api/index.js, then hits every route family through it.
import http from 'node:http';
import routerHandler from '../server/api/router';

delete process.env.MAILCHIMP_API_KEY;
delete process.env.MAILCHIMP_AUDIENCE_ID;

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra = '') {
  if (cond) {
    pass++;
    console.log(`PASS ${name}`);
  } else {
    fail++;
    console.log(`FAIL ${name} ${extra}`);
  }
}

const server = http.createServer((req: any, res: any) => {
  const chunks: Buffer[] = [];
  req.on('data', (c: Buffer) => chunks.push(c));
  req.on('end', async () => {
    const raw = Buffer.concat(chunks).toString('utf8');
    if (raw) {
      try {
        req.body = JSON.parse(raw);
      } catch {
        req.body = raw;
      }
    }
    try {
      await routerHandler(req, res);
    } catch (err: any) {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err?.message || 'test harness error' }));
      }
    }
  });
});

await new Promise<void>((resolve) => server.listen(0, resolve));
const port = (server.address() as any).port;
const base = `http://127.0.0.1:${port}`;
console.log(`router test server on ${base}`);

async function get(path: string) {
  const r = await fetch(base + path);
  return { status: r.status, text: await r.text() };
}
async function post(path: string, body: any) {
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: r.status, text: await r.text() };
}
const countCards = (html: string) => (html.match(/data-deal-card/g) || []).length;

const health = await get('/api/index?path=health');
check('/api/health via router 200', health.status === 200, `got ${health.status}`);
check('/api/health JSON ok', health.text.includes('"status":"ok"') || health.text.includes('"status": "ok"'), health.text.slice(0, 120));

const deals = await get('/api/index?path=deals&limit=5');
check('/api/deals via router 200', deals.status === 200, `got ${deals.status} ${deals.text.slice(0, 120)}`);

const stores = await get('/api/index?path=stores');
check('/api/stores via router 200', stores.status === 200, `got ${stores.status}`);

const alerts = await get('/api/index?path=alerts/price-drops');
check('/api/alerts/price-drops via router 200', alerts.status === 200, `got ${alerts.status}`);

const cvs = await get('/api/index?seoPath=/deals/cvs');
check('/deals/cvs via router 200', cvs.status === 200, `got ${cvs.status}`);
check('/deals/cvs 26 cards', countCards(cvs.text) === 26, `got ${countCards(cvs.text)}`);
check('/deals/cvs Colgate $1.00', cvs.text.includes('$1.00'));

const freeMoney = await get('/api/index?seoPath=/free-money');
check('/free-money via router 200', freeMoney.status === 200, `got ${freeMoney.status}`);
check(
  '/free-money has all 5 links',
  ['ALDAYB4', 'member542408592547', 'tzbfgwy', '70628182', '8MXB5R'].every((s) => freeMoney.text.includes(s))
);

const sitemap = await get('/api/index?route=sitemap');
check('/sitemap.xml via router 200', sitemap.status === 200, `got ${sitemap.status}`);
check('sitemap has Colgate', sitemap.text.includes('deal-cvs-colgate-optic-white-stack'));
check('sitemap has week 2026-11-29', sitemap.text.includes('2026-11-29'));
check('sitemap has no /my-list', !sitemap.text.includes('/my-list'));

const badEmail = await post('/api/index?path=subscribe', { email: 'not-an-email' });
check('subscribe bad email -> 400', badEmail.status === 400, `got ${badEmail.status} ${badEmail.text}`);

const noEnv = await post('/api/index?path=subscribe', { email: 'test@example.com' });
check('subscribe no env -> 503', noEnv.status === 503, `got ${noEnv.status} ${noEnv.text}`);

const unknown = await get('/api/index?path=definitely-not-a-route-xyz');
check('unknown api path -> 404 JSON', unknown.status === 404, `got ${unknown.status}`);

server.close();
console.log(`\nrouter test: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
