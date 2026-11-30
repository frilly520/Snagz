// Local mock test for the SEO layer (no live feeds — seed + CVS ecosystem only).
import { renderSeoRoute, getEligibleDeals, getSitemapUrls, renderSitemapXml } from '../server/seo';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra = '') {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
}
const countCards = (html: string) => (html.match(/data-deal-card/g) || []).length;

const eligible = getEligibleDeals();
console.log(`eligible deals (seed+CVS, no feeds): ${eligible.length}`);
console.log(`sitemap urls (no feeds): ${getSitemapUrls().length}`);
check('Colgate eligible', eligible.some((d) => d.id === 'deal-cvs-colgate-optic-white-stack'));
check('Sept Elvive NOT eligible', !eligible.some((d) => d.id === 'deal-cvs-loreal-elvive-free'));
check('Sept Hallmark NOT eligible', !eligible.some((d) => d.id === 'deal-cvs-hallmark-cards-free'));
check('Sept CoverGirl NOT eligible', !eligible.some((d) => d.id === 'deal-cvs-covergirl-moneymaker'));
check('Live Elvive Nov29 eligible', eligible.some((d) => d.id === 'deal-cvs-loreal-elvive-nov29'));
check('26 CVS eligible', eligible.filter((d) => d.storeId === 'store-cvs').length === 26, `got ${eligible.filter((d) => d.storeId === 'store-cvs').length}`);

const hub = await renderSeoRoute('/deals', new URLSearchParams());
check('/deals 200', hub.status === 200);
check('/deals no root div', !hub.html.includes('<div id="root">'));
check('/deals has JSON-LD ItemList', hub.html.includes('"@type":"ItemList"'));
check('/deals has email form (not set up yet)', hub.html.includes('Email signup is not set up yet'));

const cvs = await renderSeoRoute('/deals/cvs', new URLSearchParams());
check('/deals/cvs 200', cvs.status === 200);
check('/deals/cvs 26 cards', countCards(cvs.html) === 26, `got ${countCards(cvs.html)}`);
check('/deals/cvs Colgate $1.00', cvs.html.includes('$1.00'));

const q = await renderSeoRoute('/deals', new URLSearchParams('q=colgate'));
check('/deals?q=colgate finds Colgate', q.html.includes('deal-cvs-colgate-optic-white-stack') && countCards(q.html) >= 1);
const v = await renderSeoRoute('/deals/cvs', new URLSearchParams('verified=1'));
check('?verified=1 works', v.status === 200);

const week = await renderSeoRoute('/deals/week/2026-11-29', new URLSearchParams());
check('/deals/week/2026-11-29 200', week.status === 200, `got ${week.status}`);
check('/deals/week 26 cards', countCards(week.html) === 26, `got ${countCards(week.html)}`);

const badWeek = await renderSeoRoute('/deals/week/2020-01-05', new URLSearchParams());
check('empty week 404', badWeek.status === 404);

const detail = await renderSeoRoute('/deals/cvs/deal-cvs-colgate-optic-white-stack', new URLSearchParams());
check('Colgate detail 200', detail.status === 200);
check('Colgate detail Net $1.00', detail.html.includes('$1.00'));
check('Colgate detail $2 coupon', detail.html.includes('$2.00 off 2 Colgate'));
check('Colgate detail $5 ECB', detail.html.includes('$5.00 CVS ExtraBucks'));
check('Colgate detail Ends Dec 5', detail.html.includes('Dec 5, 2026'));
check('Colgate detail Product JSON-LD', detail.html.includes('"@type":"Product"'));
check('Colgate detail Copy the math', detail.html.includes('Copy the math'));
check('Colgate detail related deals', detail.html.includes('More at CVS'));

const wrongStore = await renderSeoRoute('/deals/walgreens/deal-cvs-colgate-optic-white-stack', new URLSearchParams());
check('wrong store 301 to /deals/cvs/...', wrongStore.status === 301 && (wrongStore.redirect || '') === '/deals/cvs/deal-cvs-colgate-optic-white-stack', `got ${wrongStore.status} ${wrongStore.redirect}`);

const unknown = await renderSeoRoute('/deals/bogus', new URLSearchParams());
check('unknown store 404', unknown.status === 404);
const unknownDeal = await renderSeoRoute('/deals/cvs/deal-nope', new URLSearchParams());
check('unknown deal 404', unknownDeal.status === 404);

const fm = await renderSeoRoute('/free-money', new URLSearchParams());
check('/free-money 200', fm.status === 200);
for (const link of ['rakuten.com/ALDAYB4', 'topcashback.com/ref/member542408592547', 'ibotta.com/r/tzbfgwy', 'capitaloneshopping.com/r/70628182-469a-4a55-af80-44fee48d64f3', 'referral.fetch.com/vvv3/referralsocialpostsnap?code=8MXB5R']) {
  check(`/free-money has ${link.split('/')[0]}`, fm.html.includes(link));
}
check('/free-money no PLACEHOLDER', !fm.html.includes('PLACEHOLDER'));
check('/free-money $30 Rakuten not $60', fm.html.includes('$30') && !fm.html.includes('$60'));

const fb = await renderSeoRoute('/freebies', new URLSearchParams());
check('/freebies 200', fb.status === 200);
check('/freebies says no $0 CVS deal', fb.html.includes('no $0.00 CVS deal'));

const bd = await renderSeoRoute('/best-deals', new URLSearchParams());
check('/best-deals 200', bd.status === 200);
check('/best-deals 10 ranks', (bd.html.match(/#\d+<\/div>/g) || []).length === 10, `got ${(bd.html.match(/#\d+<\/div>/g) || []).length}`);

const an = await renderSeoRoute('/ankeny', new URLSearchParams());
check('/ankeny 200', an.status === 200);
check('/ankeny 26 cards', countCards(an.html) === 26, `got ${countCards(an.html)}`);
check('/ankeny has store address', an.html.includes('104 E 1st St'));

const ff = await renderSeoRoute('/free-food', new URLSearchParams());
check('/free-food 200', ff.status === 200);
check('/free-food has ZIP picker', ff.html.includes('id="snagz-zip"'));
check('/free-food has geolocation', ff.html.includes('navigator.geolocation'));
check('/free-food Taco John Dec 31', ff.html.includes('Dec 31, 2026'));
check('/free-food $1 drinks none verified', ff.html.includes('No $1 drinks verified'));

const ml = await renderSeoRoute('/my-list', new URLSearchParams());
check('/my-list 200', ml.status === 200);
check('/my-list noindex', ml.html.includes('noindex'));

const sm = renderSitemapXml();
check('sitemap has /deals/cvs', sm.includes('<loc>https://snagz.vercel.app/deals/cvs</loc>'));
check('sitemap has Colgate', sm.includes('deal-cvs-colgate-optic-white-stack'));
check('sitemap has week 2026-11-29', sm.includes('/deals/week/2026-11-29'));
check('sitemap excludes /my-list', !sm.includes('/my-list'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
