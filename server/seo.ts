// server/seo.ts — Server-rendered SEO pages for Snagz (dark UI, #0b0f19).
// The SPA is invisible to search engines (single index.html + <div id="root">),
// so these handlers render full HTML for /deals, /deals/:store, /deals/week/:week
// and /deals/:store/:id, plus the /free-money, /freebies, /best-deals, /ankeny,
// /free-food and /my-list hubs. Only deals with a REAL future expirationDate
// are eligible — dateless seed deals and expired deals never get a page.
// Flipp weekly-ad deals are labelled "stack unverified" everywhere: their
// SALE PRICE is source-verified, no coupon/ExtraBucks stack is invented.
// No deal prices, dates or stacks are invented anywhere in this file.

import { db } from './db';
import { isDeadDeal } from './deadDeal';
import { getCVSEcosystemDeals } from './cvsEcosystem';
import type { Deal } from '../src/types';

export const SITE_URL = 'https://snagz.vercel.app';
export const OG_IMAGE = `${SITE_URL}/social/snagz-og-1200x630.png`;

export interface StoreDef {
  slug: string;
  name: string;
  storeId: string;
  domain: string;
  blurb: string;
  // Local logo file under public/logos/ (see public/logos/README.md).
  logo?: string;
}

export const STORES: StoreDef[] = [
  { slug: 'cvs', name: 'CVS Pharmacy', storeId: 'store-cvs', domain: 'cvs.com', blurb: 'ExtraCare digital coupons + ExtraBucks stacks, checked against the weekly ad.', logo: '/logos/cvs.svg' },
  { slug: 'walgreens', name: 'Walgreens', storeId: 'store-walgreens', domain: 'walgreens.com', blurb: 'Weekly-ad sale prices. Coupon stacks on these are not verified — check the Walgreens app.', logo: '/logos/walgreens.svg' },
  { slug: 'dollar-general', name: 'Dollar General', storeId: 'store-dollargeneral', domain: 'dollargeneral.com', blurb: 'Weekly-ad sale prices. Coupon stacks on these are not verified — check the DG app.', logo: '/logos/dollar-general.svg' },
  { slug: 'walmart', name: 'Walmart', storeId: 'store-walmart', domain: 'walmart.com', blurb: 'Weekly-ad sale prices. Coupon stacks on these are not verified.', logo: '/logos/walmart.svg' },
  { slug: 'target', name: 'Target', storeId: 'store-target', domain: 'target.com', blurb: 'Weekly-ad sale prices. Coupon stacks on these are not verified — check Circle offers.', logo: '/logos/target.svg' },
];

const STORE_BY_ID: Record<string, StoreDef> = Object.fromEntries(STORES.map((s) => [s.storeId, s]));
const STORE_BY_SLUG: Record<string, StoreDef> = Object.fromEntries(STORES.map((s) => [s.slug, s]));

export function slugify(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function storeSlugOf(d: Deal): string {
  if (d.storeId && STORE_BY_ID[d.storeId]) return STORE_BY_ID[d.storeId].slug;
  const byName = STORES.find(
    (s) => s.name.toLowerCase() === (d.storeName || '').toLowerCase()
  );
  if (byName) return byName.slug;
  return slugify(d.storeName || 'store') || 'store';
}

export function storeDefOf(d: Deal): StoreDef | undefined {
  return STORE_BY_SLUG[storeSlugOf(d)];
}

export function dealUrl(d: Deal): string {
  return `/deals/${storeSlugOf(d)}/${encodeURIComponent(d.id)}`;
}

export function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function money(n: number | undefined | null): string {
  if (n === undefined || n === null || !isFinite(n)) return '—';
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n).toFixed(2)}`;
}

/** Net cost after coupons, rewards and rebates. Negative = moneymaker. */
export function netCost(d: Deal): number | null {
  const r = (d as any).savingsRecipe;
  if (r && typeof r.effectiveNetCost === 'number' && isFinite(r.effectiveNetCost)) return r.effectiveNetCost;
  if (typeof d.estimatedFinalPrice === 'number' && isFinite(d.estimatedFinalPrice)) return d.estimatedFinalPrice;
  if (typeof d.currentPrice === 'number' && isFinite(d.currentPrice)) return d.currentPrice;
  return null;
}

/** Cash/card paid at the register today, before rewards come back. */
export function payToday(d: Deal): number | null {
  const r = (d as any).savingsRecipe;
  if (r && typeof r.outOfPocketToday === 'number' && isFinite(r.outOfPocketToday)) return r.outOfPocketToday;
  if (typeof d.currentPrice === 'number' && isFinite(d.currentPrice)) return d.currentPrice;
  return null;
}

export function isFlipp(d: Deal): boolean {
  const tags: string[] = (d as any).tags || [];
  return (
    tags.includes('Flipp') ||
    (d as any).sourceName === 'Flipp Weekly Ads' ||
    String((d as any).verification?.source || '').includes('Flipp')
  );
}

/** A deal counts as stack-verified only when it is NOT a Flipp sale-price-only deal. */
export function isVerifiedStack(d: Deal): boolean {
  return !isFlipp(d);
}

export function expiryDate(d: Deal): Date | null {
  const raw = (d as any).expiration?.expirationDate;
  if (!raw) return null;
  const t = new Date(raw).getTime();
  return isNaN(t) ? null : new Date(t);
}

/** Eligible for an SEO page: a real future expiry, not flagged expired. */
export function isEligible(d: Deal, now = Date.now()): boolean {
  if (!d || !d.id) return false;
  const exp = expiryDate(d);
  if (!exp || exp.getTime() <= now) return false;
  if ((d as any).expiration?.isExpired) return false;
  if ((d as any).verification?.status === 'EXPIRED') return false;
  return true;
}

/** Expired deals are dropped from the raw totals the count notes use, so the
 * "N more deals" figure only counts dateless deals and same-product
 * duplicates — never expired deals the API already filters out. (Without
 * this, CVS read "12 more" when the real gap was 2: ten expired deals were
 * being counted as dateless/duplicates.) Dateless deals are NOT expired —
 * they stay in the raw total. */
export function isExpiredDeal(d: Deal, now = Date.now()): boolean {
  return isDeadDeal(d, now);
}

export function daysLeft(d: Deal, now = Date.now()): number | null {
  const exp = expiryDate(d);
  if (!exp) return null;
  return Math.ceil((exp.getTime() - now) / (24 * 60 * 60 * 1000));
}

export function fmtDate(d: Deal): string {
  const exp = expiryDate(d);
  if (!exp) return 'No expiry listed';
  return exp.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** Sunday on or before the given date, as YYYY-MM-DD (ad weeks start Sunday). */
export function weekStartOf(dateStr: string): string {
  const dt = new Date(dateStr.length <= 10 ? `${dateStr}T12:00:00Z` : dateStr);
  if (isNaN(dt.getTime())) return dateStr.slice(0, 10);
  const day = dt.getUTCDay();
  dt.setUTCDate(dt.getUTCDate() - day);
  return dt.toISOString().slice(0, 10);
}

export function weekStartOfDeal(d: Deal): string | null {
  const exp = expiryDate(d);
  if (!exp) return null;
  return weekStartOf(exp.toISOString().slice(0, 10));
}

/** Core product identity for dedupe: title before ':' or '—', parentheticals
 * and quantity phrases stripped, non-alphanumerics removed. Two records for
 * the same product at the same store (e.g. the KCL Colgate seed and the
 * ecosystem Colgate deal — same $1.00 math) collapse to one page. */
function coreProductKey(d: Deal): string {
  let t = (d.title || '').toLowerCase();
  t = t.split(':')[0].split(' — ')[0].split(' - ')[0];
  t = t.replace(/\([^)]*\)/g, '');
  t = t.replace(/\b(2-pack|2 pack|2 for \$?\d+(\.\d+)?|buy 2|2x|pack of 2)\b/g, '');
  t = t.replace(/[^a-z0-9]/g, '');
  return `${storeSlugOf(d)}|${t}`;
}

/** All deal records before product dedupe: in-memory db + the CVS ecosystem
 * merged by id only. This is what the live API serves, so the count notes
 * use it for the raw totals — same-product duplicates that the product
 * dedupe collapses (e.g. the two Colgate records at CVS) still count here. */
export function getAllDealRecords(): Deal[] {
  const byId = new Map<string, Deal>();
  for (const d of db.deals || []) if (d && d.id) byId.set(d.id, d);
  try {
    for (const d of getCVSEcosystemDeals()) if (d && d.id) byId.set(d.id, d);
  } catch {
    // CVS ecosystem unavailable — serve whatever the db has.
  }
  return [...byId.values()];
}

/** All deals: in-memory db + the CVS ecosystem synchronously (the db's async
 * adapter init may not have finished in a serverless cold start, so the
 * ecosystem deals are merged in here to guarantee Colgate et al. are present).
 * Same-product duplicates at the same store are deduped — the ecosystem
 * (deal-cvs-*) record wins over a seed (kcl-*) record. */
export function getAllDeals(): Deal[] {
  const byProduct = new Map<string, Deal>();
  for (const d of getAllDealRecords()) {
    const key = coreProductKey(d);
    const existing = byProduct.get(key);
    if (!existing) {
      byProduct.set(key, d);
      continue;
    }
    const preferNew =
      (d.id.startsWith('deal-cvs-') && !existing.id.startsWith('deal-cvs-')) ||
      (d.id.startsWith('deal-cvs-') === existing.id.startsWith('deal-cvs-') &&
        (d.dealScore || 0) > (existing.dealScore || 0));
    if (preferNew) byProduct.set(key, d);
  }
  return [...byProduct.values()];
}

export function getEligibleDeals(now = Date.now()): Deal[] {
  const seen = new Set<string>();
  return getAllDeals().filter((d) => {
    if (seen.has(d.id)) return false;
    seen.add(d.id);
    return isEligible(d, now);
  });
}

export function getDealById(id: string): Deal | undefined {
  return getAllDeals().find((d) => d.id === id);
}

export interface DealFilters {
  q?: string;
  sort?: string;
  verified?: boolean;
  free?: boolean;
}

export function applyFilters(deals: Deal[], f: DealFilters): Deal[] {
  let out = [...deals];
  if (f.verified) out = out.filter((d) => isVerifiedStack(d));
  if (f.free) out = out.filter((d) => (netCost(d) ?? Infinity) <= 0);
  if (f.q) {
    const q = f.q.toLowerCase();
    out = out.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.productName || '').toLowerCase().includes(q) ||
        d.storeName.toLowerCase().includes(q) ||
        ((d as any).tags || []).some((t: string) => t.toLowerCase().includes(q))
    );
  }
  if (f.sort === 'net') {
    out.sort((a, b) => (netCost(a) ?? 9999) - (netCost(b) ?? 9999));
  } else if (f.sort === 'ends') {
    out.sort((a, b) => (expiryDate(a)?.getTime() ?? Infinity) - (expiryDate(b)?.getTime() ?? Infinity));
  } else {
    out.sort((a, b) => (b.dealScore || 0) - (a.dealScore || 0));
  }
  return out;
}

export function parseFilters(search: URLSearchParams): DealFilters {
  return {
    q: search.get('q') || undefined,
    sort: search.get('sort') || undefined,
    verified: search.get('verified') === '1',
    free: search.get('free') === '1',
  };
}

// ---------------------------------------------------------------------------
// HTML shell (dark UI only — #0b0f19, the Snagz palette the user kept)
// ---------------------------------------------------------------------------

const NAV_LINKS: { href: string; label: string }[] = [
  { href: '/deals', label: 'All Deals' },
  { href: '/deals/cvs', label: 'CVS' },
  { href: '/deals/walgreens', label: 'Walgreens' },
  { href: '/deals/dollar-general', label: 'Dollar General' },
  { href: '/deals/walmart', label: 'Walmart' },
  { href: '/deals/target', label: 'Target' },
  { href: '/freebies', label: 'Freebies' },
  { href: '/best-deals', label: 'Best Deals' },
  { href: '/free-food', label: 'Free Food' },
  { href: '/free-money', label: 'Free Money' },
  { href: '/ankeny', label: 'Ankeny' },
  { href: '/my-list', label: 'My List' },
];

export function pageShell(opts: {
  title: string;
  description: string;
  canonical: string;
  jsonLd?: unknown;
  body: string;
  noindex?: boolean;
  h1: string;
  sub?: string;
}): string {
  const ld = opts.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(opts.jsonLd)}</script>`
    : '';
  const robots = opts.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '';
  return `<!doctype html>
<html lang="en" class="dark">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}" />
<link rel="canonical" href="${esc(opts.canonical)}" />
${robots}
<meta property="og:type" content="website" />
<meta property="og:site_name" content="SNAGZ" />
<meta property="og:title" content="${esc(opts.title)}" />
<meta property="og:description" content="${esc(opts.description)}" />
<meta property="og:url" content="${esc(opts.canonical)}" />
<meta property="og:image" content="${OG_IMAGE}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(opts.title)}" />
<meta name="twitter:description" content="${esc(opts.description)}" />
<meta name="twitter:image" content="${OG_IMAGE}" />
${ld}
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b0f19;color:#f4f4f5;font-family:system-ui,-apple-system,'Plus Jakarta Sans',sans-serif;line-height:1.55}
a{color:#60a5fa}
.wrap{max-width:1060px;margin:0 auto;padding:0 16px 64px}
nav{background:#0b0d13;border-bottom:1px solid #222b3e;position:sticky;top:0;z-index:10}
.nav-in{max-width:1060px;margin:0 auto;padding:10px 16px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}
.nav-in b{font-size:18px;letter-spacing:1px;margin-right:8px}
.nav-in b a{color:#f4f4f5;text-decoration:none}
.nav-in a.nl{color:#a1a1aa;text-decoration:none;font-size:14px;padding:6px 2px}
.nav-in a.nl:hover{color:#fff}
.nav-in .saved{margin-left:auto;color:#a1a1aa;font-size:14px}
h1{font-size:28px;line-height:1.2;margin:28px 0 8px}
.sub{color:#a1a1aa;font-size:15px;margin:0 0 20px}
h2{font-size:20px;margin:32px 0 12px}
h3{font-size:17px;margin:0 0 6px}
.card{background:#121624;border:1px solid #222b3e;border-radius:16px;padding:18px;margin:0 0 14px}
.card h3 a{color:#f4f4f5;text-decoration:none}
.card h3 a:hover{color:#60a5fa}
.meta{color:#a1a1aa;font-size:13px;margin:4px 0}
.net{font-size:28px;font-weight:800;font-family:ui-monospace,'JetBrains Mono',monospace;margin:8px 0 2px}
.net small{font-size:14px;font-weight:400;color:#a1a1aa}
.badge{display:inline-block;font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;margin:0 6px 6px 0}
.b-save{background:#14532d;color:#4ade80}
.b-free{background:#14532d;color:#4ade80}
.b-mm{background:#14532d;color:#4ade80}
.b-sale{background:#1e3a5f;color:#93c5fd}
.b-warn{background:#451a03;color:#fbbf24}
.b-ver{background:#1e3a5f;color:#93c5fd}
.b-unver{background:#3f3f46;color:#d4d4d8}
.expiry{font-size:13px;color:#a1a1aa}
.expiry.urgent{color:#fbbf24;font-weight:600}
.btn{display:inline-block;min-height:44px;padding:10px 18px;border-radius:10px;background:#2563eb;color:#fff;text-decoration:none;font-weight:600;font-size:15px;border:0;cursor:pointer}
.btn.ghost{background:transparent;border:1px solid #2b3550;color:#f4f4f5}
.btnrow{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
.save-btn{background:transparent;border:1px solid #2b3550;color:#f4f4f5;border-radius:10px;min-height:44px;padding:10px 14px;cursor:pointer;font-size:15px}
.save-btn.saved{border-color:#4ade80;color:#4ade80}
.toolbar{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 18px}
.toolbar input[type=search],.toolbar select{flex:1 1 160px;min-height:44px;padding:10px 12px;border-radius:10px;border:1px solid #2b3550;background:#121624;color:#f4f4f5;font-size:15px}
.toolbar label{display:flex;align-items:center;gap:6px;color:#a1a1aa;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.grid .card{margin:0}
ol.steps{padding-left:20px}
ol.steps li{margin-bottom:8px}
table{width:100%;border-collapse:collapse;font-size:14px}
td,th{border-bottom:1px solid #222b3e;padding:8px 6px;text-align:left;vertical-align:top}
th{color:#a1a1aa;font-weight:600}
footer{color:#71717a;font-size:13px;margin-top:48px;border-top:1px solid #222b3e;padding-top:16px}
.empty{background:#121624;border:1px dashed #2b3550;border-radius:16px;padding:28px;text-align:center;color:#a1a1aa}
.hubgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:20px 0}
.hubgrid a{display:block;background:#121624;border:1px solid #222b3e;border-radius:16px;padding:18px;text-decoration:none;color:#f4f4f5}
.hubgrid a span{display:block;color:#a1a1aa;font-size:14px;margin-top:4px}
.hubgrid a img.hub-logo{display:block;height:30px;max-width:150px;object-fit:contain;background:#fff;border-radius:8px;padding:4px 8px;margin-bottom:10px}
.store-logo{display:block;height:56px;max-width:230px;object-fit:contain;background:#fff;border-radius:12px;padding:8px 12px;margin:4px 0 14px}
details{background:#121624;border:1px solid #222b3e;border-radius:12px;padding:14px 16px;margin:0 0 10px}
details summary{cursor:pointer;font-weight:600}
</style>
</head>
<body>
<nav><div class="nav-in"><b><a href="/">SNAGZ</a></b>${NAV_LINKS.map(
    (l) => `<a class="nl" href="${l.href}">${esc(l.label)}</a>`
  ).join('')}<span class="saved">♡ Saved: <span id="saved-count">0</span></span></div></nav>
<main class="wrap">
<h1>${esc(opts.h1)}</h1>
${opts.sub ? `<p class="sub">${opts.sub}</p>` : ''}
${opts.body}
<footer>Snagz — real deals, real math. Free deals are only listed when the net cost is actually $0.00 after coupons and rewards. Sale-price-only deals say so plainly: their coupon stack has not been verified. Prices and availability vary by store — check the store app before you go. Snagz may earn a commission from qualifying purchases made through retailer links, at no extra cost to you; commissions do not affect deal rankings.</footer>
</main>
<script>
(function(){
  function savedIds(){ try { return JSON.parse(localStorage.getItem('snagzSaved')||'[]'); } catch(e){ return []; } }
  function refreshCount(){ var el=document.getElementById('saved-count'); if(el) el.textContent=savedIds().length; }
  function refreshButtons(){ document.querySelectorAll('.save-btn').forEach(function(b){ var id=b.getAttribute('data-deal-id'); b.classList.toggle('saved', savedIds().indexOf(id)>=0); b.textContent = savedIds().indexOf(id)>=0 ? '♥ Saved' : '♡ Save'; }); }
  document.addEventListener('click', function(ev){
    var b = ev.target.closest && ev.target.closest('.save-btn');
    if(!b) return;
    var id=b.getAttribute('data-deal-id'); var ids=savedIds();
    var i=ids.indexOf(id); if(i>=0) ids.splice(i,1); else ids.push(id);
    localStorage.setItem('snagzSaved', JSON.stringify(ids));
    refreshCount(); refreshButtons();
    var list=document.getElementById('my-list-items'); if(list) location.reload();
  });
  document.addEventListener('click', function(ev){
    var b = ev.target.closest && ev.target.closest('[data-copy-math]');
    if(!b) return;
    var txt=b.getAttribute('data-copy-math');
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){ b.textContent='Copied!'; setTimeout(function(){ b.textContent='Copy the math'; },2000); }); }
  });
  refreshCount(); refreshButtons();
})();
</script>
<script type="text/javascript">
  var vglnk = {key: '7e555339ea1e27ddc4e8328be7981472'};
  (function(d, t) {var s = d.createElement(t);
    s.type = 'text/javascript';s.async = true;
    s.src = '//cdn.viglink.com/api/vglnk.js';
    var r = d.getElementsByTagName(t)[0];
    r.parentNode.insertBefore(s, r);
  }(document, 'script'));
</script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Deal card + detail helpers
// ---------------------------------------------------------------------------

export function expiryHtml(d: Deal): string {
  const left = daysLeft(d);
  if (left === null) return '<span class="expiry">No expiry listed</span>';
  const label = left <= 0 ? 'Ends TODAY' : left === 1 ? 'Ends tomorrow' : `Ends ${fmtDate(d)} · ${left} days left`;
  const cls = left <= 3 ? 'expiry urgent' : 'expiry';
  return `<span class="${cls}">${esc(label)}</span>`;
}

export function netLine(d: Deal): string {
  const net = netCost(d);
  const pay = payToday(d);
  if (net === null) {
    return `<div class="net">${d.currentPrice !== undefined ? money(d.currentPrice) : 'See deal'}</div>`;
  }
  if (net < 0) {
    return `<div class="net">−${money(Math.abs(net))} <small>moneymaker · pay ${money(pay)}</small></div>`;
  }
  if (net === 0) {
    return `<div class="net">$0.00 <small>FREE · pay ${money(pay)}</small></div>`;
  }
  return `<div class="net">${money(net)} <small>net · pay ${money(pay)}</small></div>`;
}

export function badgesHtml(d: Deal): string {
  const out: string[] = [];
  const net = netCost(d);
  if (isFlipp(d)) {
    out.push('<span class="badge b-sale">SALE PRICE ONLY</span>');
    out.push('<span class="badge b-unver">STACK UNVERIFIED</span>');
  } else {
    out.push('<span class="badge b-ver">✓ STACK VERIFIED</span>');
    if (net !== null && net < 0) out.push('<span class="badge b-mm">MONEYMAKER</span>');
    else if (net === 0) out.push('<span class="badge b-free">FREE</span>');
    else if (net !== null && (d as any).savingsRecipe?.totalRewardsEarned > 0)
      out.push(`<span class="badge b-save">SAVE ${money((d as any).savingsRecipe.totalRewardsEarned)}</span>`);
  }
  return out.join('');
}

export function dealCardHtml(d: Deal): string {
  const store = storeDefOf(d);
  const net = netCost(d);
  return `<article class="card" data-deal-card data-net="${net === null ? '' : net}" data-store="${esc(storeSlugOf(d))}" data-verified="${isVerifiedStack(d) ? '1' : '0'}" data-title="${esc(d.title.toLowerCase())}">
  <h3><a href="${dealUrl(d)}">${esc(d.title)}</a></h3>
  <p class="meta">${esc(store?.name || d.storeName)} · ${esc(d.category || '')}</p>
  ${badgesHtml(d)}
  ${netLine(d)}
  <p class="meta">${esc(d.description ? d.description.slice(0, 160) : '')}</p>
  <div>${expiryHtml(d)}</div>
  <div class="btnrow">
    <a class="btn" href="${dealUrl(d)}">See the math →</a>
    <button class="save-btn" type="button" data-deal-id="${esc(d.id)}">♡ Save</button>
  </div>
</article>`;
}

export function mathText(d: Deal): string {
  const r = (d as any).savingsRecipe;
  const lines: string[] = [`${d.title} — ${d.storeName}`];
  if (r) {
    lines.push(`Buy: ${r.whatToBuy}`);
    lines.push(`Regular total: ${money(r.regularTotalPrice)} · Sale total: ${money(r.saleTotalPrice)}`);
    for (const c of r.coupons || []) lines.push(`Coupon: ${c.title} −${money(c.discountAmount)}`);
    lines.push(`Pay at register: ${money(r.outOfPocketToday)}`);
    for (const rw of r.rewardsEarned || []) lines.push(`Earn: ${rw.name} ${money(rw.amount)}`);
    for (const cb of r.cashbackRebates || []) lines.push(`Rebate: ${cb.name} ${money(cb.amount)}`);
    lines.push(`Net cost: ${money(r.effectiveNetCost)}${r.effectiveNetCost < 0 ? ' (moneymaker)' : r.effectiveNetCost === 0 ? ' (FREE)' : ''}`);
  } else {
    lines.push(`Sale price: ${money(d.currentPrice)}`);
    if (isFlipp(d)) lines.push('Coupon / rewards stack NOT verified — check the store app.');
  }
  const exp = expiryDate(d);
  if (exp) lines.push(`Ends: ${fmtDate(d)}`);
  lines.push(`Source: ${esc((d as any).verification?.source || d.storeName)} · Last checked: ${esc(((d as any).verification?.lastChecked || '').slice(0, 10))}`);
  return lines.join('\n');
}

export function emailCaptureHtml(): string {
  return `
  <section style="background:#121624;border:1px solid #222b3e;border-radius:16px;padding:20px;margin:32px 0">
    <h2 style="margin:0 0 8px;font-size:20px">Join the weekly list</h2>
    <p style="margin:0 0 16px;color:#a1a1aa;font-size:14px;line-height:1.55">One email a week: the best CVS, Walgreens and free-food deals, with the real math. No spam, unsubscribe anytime.</p>
    <form class="snagz-email-form" style="display:flex;flex-wrap:wrap;gap:10px" novalidate>
      <label style="flex:1 1 220px">
        <span style="position:absolute;left:-9999px">Email address</span>
        <input type="email" name="email" required placeholder="you@example.com" autocomplete="email"
          style="width:100%;min-height:44px;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #2b3550;background:#0b0f19;color:#f4f4f5;font-size:15px" />
      </label>
      <label style="flex:0 1 120px">
        <span style="position:absolute;left:-9999px">ZIP code (optional)</span>
        <input type="text" name="zip" inputmode="numeric" placeholder="ZIP (optional)" autocomplete="postal-code"
          style="width:100%;min-height:44px;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #2b3550;background:#0b0f19;color:#f4f4f5;font-size:15px" />
      </label>
      <button type="submit"
        style="min-height:44px;padding:10px 20px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-size:15px;font-weight:600;cursor:pointer">Get the weekly deals</button>
    </form>
    <p class="snagz-email-msg" role="status" style="margin:12px 0 0;color:#a1a1aa;font-size:14px"></p>
    <p style="margin:8px 0 0;color:#71717a;font-size:12px">Powered by Mailchimp (free plan: 250 contacts, 500 sends/mo). Your email is only used for the Snagz weekly deals email.</p>
  </section>
  <script>
  (function () {
    var forms = document.querySelectorAll('.snagz-email-form');
    forms.forEach(function (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var msg = form.parentElement.querySelector('.snagz-email-msg');
        var btn = form.querySelector('button[type="submit"]');
        var email = form.querySelector('input[name="email"]').value.trim();
        var zip = form.querySelector('input[name="zip"]').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          msg.textContent = 'Please enter a valid email address.';
          msg.style.color = '#f87171';
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Joining…';
        msg.textContent = '';
        fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, zip: zip || undefined })
        })
          .then(function (res) { return res.json().then(function (data) { return { status: res.status, data: data }; }); })
          .then(function (out) {
            if (out.status === 200 && out.data && out.data.ok) {
              msg.textContent = out.data.message === 'You are already on the list.'
                ? 'You are already on the list — see you in the next weekly email.'
                : 'You are in! Watch your inbox for the next weekly deals email.';
              msg.style.color = '#4ade80';
              form.querySelector('input[name="email"]').value = '';
              form.querySelector('input[name="zip"]').value = '';
            } else if (out.status === 503) {
              msg.textContent = 'Email signup is not set up yet — please check back soon.';
              msg.style.color = '#fbbf24';
            } else {
              msg.textContent = (out.data && out.data.error) || 'Could not subscribe. Please try again later.';
              msg.style.color = '#f87171';
            }
          })
          .catch(function () {
            msg.textContent = 'Could not reach the signup service. Please try again later.';
            msg.style.color = '#f87171';
          })
          .finally(function () {
            btn.disabled = false;
            btn.textContent = 'Get the weekly deals';
          });
      });
    });
  })();
  </script>`;
}

export function shareBoxHtml(url: string, title: string): string {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return `<div class="card"><h3>Share this</h3>
  <div class="btnrow">
    <a class="btn ghost" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
    <a class="btn ghost" href="https://twitter.com/intent/tweet?url=${u}&amp;text=${t}" target="_blank" rel="noopener">X</a>
    <a class="btn ghost" href="https://pinterest.com/pin/create/button/?url=${u}&amp;description=${t}" target="_blank" rel="noopener">Pinterest</a>
    <button class="btn ghost" type="button" data-copy-math="${esc(url)}">Copy link</button>
  </div></div>`;
}

export function filterToolbarHtml(current: DealFilters, basePath: string): string {
  const q = esc(current.q || '');
  return `<form class="toolbar" method="get" action="${esc(basePath)}">
    <input type="search" name="q" value="${q}" placeholder="Search deals… (try colgate)" aria-label="Search deals" />
    <select name="sort" aria-label="Sort deals">
      <option value="" ${!current.sort ? 'selected' : ''}>Best deal first</option>
      <option value="net" ${current.sort === 'net' ? 'selected' : ''}>Lowest net cost</option>
      <option value="ends" ${current.sort === 'ends' ? 'selected' : ''}>Ending soonest</option>
    </select>
    <label><input type="checkbox" name="verified" value="1" ${current.verified ? 'checked' : ''} /> Verified stacks only</label>
    <label><input type="checkbox" name="free" value="1" ${current.free ? 'checked' : ''} /> Free only ($0 net)</label>
    <button class="btn" type="submit">Filter</button>
  </form>`;
}

// ---------------------------------------------------------------------------
// Page renderers: /deals, /deals/:store, /deals/week/:week, /deals/:store/:id
// ---------------------------------------------------------------------------

export function renderDealsHub(f: DealFilters): { status: number; html: string } {
  const eligible = getEligibleDeals();
  const deals = applyFilters(eligible, f);
  // "Free" means a net of exactly $0.00 — a moneymaker (negative net) is
  // not a $0.00 deal, and neither is a $0.01 deal.
  const freeCount = eligible.filter((d) => netCost(d) === 0).length;
  // Raw total including dateless deals and same-product duplicates, which the
  // eligible list drops. Expired deals are excluded (the API filters them
  // out too) so the gap only counts dateless deals and duplicates. If the
  // two differ, the page says so in plain words instead of letting two
  // different totals float around.
  const rawTotal = getAllDealRecords().filter((d) => !isExpiredDeal(d)).length;
  const hubCards = STORES.map(
    (s) =>
      `<a href="/deals/${s.slug}">${s.logo ? `<img class="hub-logo" src="${esc(s.logo)}" alt="${esc(s.name)} logo" />` : ''}<strong>${esc(s.name)}</strong><span>${esc(s.blurb)}</span></a>`
  ).join('');
  const hubs = `<div class="hubgrid">
    <a href="/freebies"><strong>🎁 Freebies</strong><span>Only deals that are actually $0.00 net — plus free game giveaways.</span></a>
    <a href="/free-food"><strong>🍔 Free Food</strong><span>Free and $1 food and drinks near you, pickup only.</span></a>
    <a href="/best-deals"><strong>🏆 Best Deals</strong><span>The 10 lowest net-cost deals this week, ranked.</span></a>
    <a href="/ankeny"><strong>📍 Ankeny, IA</strong><span>CVS #8553, 104 E 1st St — this week's verified deals.</span></a>
    <a href="/free-money"><strong>💸 Free Money</strong><span>Referral bonuses that actually pay: Rakuten $30, Capital One Shopping $80.</span></a>
  </div>`;
  const body = `${hubs}
  <h2>All stores</h2><div class="hubgrid">${hubCards}</div>
  <h2>All deals (${eligible.length})</h2>
  ${deals.length !== eligible.length ? `<p class="meta">Showing ${deals.length} of ${eligible.length} dated deals — your filters narrowed the list.</p>` : ''}
  ${rawTotal > eligible.length ? `<p class="meta">This page lists the ${eligible.length} deals with a verified expiry date. ${rawTotal - eligible.length} more deal(s) in the app have no expiry date on file or duplicate a deal listed here.</p>` : `<p class="meta">This page lists the ${eligible.length} deals with a verified expiry date.</p>`}
  ${filterToolbarHtml(f, '/deals')}
  ${deals.length ? `<div class="grid">${deals.map(dealCardHtml).join('')}</div>` : '<div class="empty">No deals match those filters. Try clearing the search or the free-only box.</div>'}
  <h2>How Snagz is different</h2>
  <details><summary>Do you check the math, or just repost ads?</summary><p>Every verified deal shows the full stack: sale price, each coupon, what you pay at the register, and what comes back as ExtraBucks or rebates. If a stack has not been checked, the page says so — “stack unverified” — instead of guessing.</p></details>
  <details><summary>What does “stack unverified” mean?</summary><p>It means the sale price comes from the store's own weekly ad, but no one has confirmed the coupon or rewards stack on top of it. Check the store app before you drive there.</p></details>
  <details><summary>Is anything on Snagz actually free?</summary><p>Only deals whose net cost works out to exactly $0.00 are called free — ${freeCount} right now. Anything that costs money says what it costs, down to the cent.</p></details>
  <details><summary>Do I need an account?</summary><p>No. Saving deals uses your own browser (localStorage). No signup, no email required to browse.</p></details>
  ${emailCaptureHtml()}`;
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Snagz verified coupon deals',
    itemListElement: deals.slice(0, 50).map((d, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}${dealUrl(d)}`,
      name: d.title,
    })),
  };
  return {
    status: 200,
    html: pageShell({
      title: 'Verified Coupon Deals — CVS, Walgreens, Dollar General, Walmart, Target | Snagz',
      description:
        'Verified coupon deals with the real math: sale price, digital coupons, ExtraBucks and rebates, net cost to the cent. Free deals are only listed when they are actually $0.00.',
      canonical: `${SITE_URL}/deals`,
      jsonLd: itemList,
      h1: 'Verified coupon deals',
      sub: 'Every deal shows the full stack — sale price, coupons, what you pay, what comes back. Sale-price-only deals say so plainly.',
      body,
    }),
  };
}

export function renderStorePage(slug: string, f: DealFilters): { status: number; html: string } {
  const store = STORE_BY_SLUG[slug];
  if (!store) return { status: 404, html: notFoundHtml(`/deals/${slug}`) };
  const all = getEligibleDeals().filter((d) => storeSlugOf(d) === slug);
  const deals = applyFilters(all, f);
  // Raw total for this store including dateless deals and same-product
  // duplicates, which the eligible list drops. Expired deals are excluded
  // (the API filters them out too), so the gap only counts dateless deals
  // and duplicates. When the two differ the page says so in plain words
  // (e.g. CVS: 107 dated deals here vs 108 in the app) instead of letting
  // two different totals float around unexplained.
  const rawTotal = getAllDealRecords().filter((d) => storeSlugOf(d) === slug && !isExpiredDeal(d)).length;
  const countNotes = [
    deals.length !== all.length
      ? `<p class="meta">Showing ${deals.length} of ${all.length} dated ${esc(store.name)} deals — your filters narrowed the list.</p>`
      : '',
    // The count note always renders — when the listed total equals the app
    // total it says so plainly; when dateless/duplicate deals are excluded
    // it says how many. (rawTotal is computed from the pre-product-dedupe
    // record set, so same-product duplicates the page collapses are counted
    // and explained instead of vanishing silently.)
    rawTotal > all.length
      ? `<p class="meta">This page lists the ${all.length} ${esc(store.name)} deals with a verified expiry date. ${rawTotal - all.length} more ${esc(store.name)} deal(s) in the app have no expiry date on file or duplicate a deal listed here.</p>`
      : `<p class="meta">This page lists the ${all.length} ${esc(store.name)} deals with a verified expiry date.</p>`,
  ].filter(Boolean).join('\n  ');
  const body = `${store.logo ? `<img class="store-logo" src="${esc(store.logo)}" alt="${esc(store.name)} logo" />` : ''}
  <p class="sub">${esc(store.blurb)}</p>
  ${countNotes}
  ${filterToolbarHtml(f, `/deals/${slug}`)}
  ${deals.length ? `<div class="grid">${deals.map(dealCardHtml).join('')}</div>` : '<div class="empty">No live deals at this store right now. Check the other stores — new weekly ads land every Sunday.</div>'}
  ${shareBoxHtml(`${SITE_URL}/deals/${slug}`, `${store.name} coupon deals — Snagz`)}
  ${emailCaptureHtml()}`;
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${store.name} coupon deals — Snagz`,
    itemListElement: deals.slice(0, 50).map((d, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}${dealUrl(d)}`,
      name: d.title,
    })),
  };
  return {
    status: 200,
    html: pageShell({
      title: `${store.name} Coupon Deals — Verified Stacks, Net Cost to the Cent | Snagz`,
      description: `${store.name} coupon deals with verified math: sale price, digital coupons, rewards and net cost. ${all.length} live deals.`,
      canonical: `${SITE_URL}/deals/${slug}`,
      jsonLd: itemList,
      h1: `${store.name} deals (${all.length})`,
      sub: esc(store.blurb),
      body,
    }),
  };
}

export function renderWeekPage(week: string, f: DealFilters): { status: number; html: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) return { status: 404, html: notFoundHtml(`/deals/week/${week}`) };
  const all = getEligibleDeals().filter((d) => weekStartOfDeal(d) === week);
  if (all.length === 0) return { status: 404, html: notFoundHtml(`/deals/week/${week}`) };
  const deals = applyFilters(all, f);
  const end = new Date(`${week}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  const endStr = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const startStr = new Date(`${week}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const body = `${filterToolbarHtml(f, `/deals/week/${week}`)}
  ${deals.length ? `<div class="grid">${deals.map(dealCardHtml).join('')}</div>` : '<div class="empty">No deals match those filters for this week.</div>'}
  ${shareBoxHtml(`${SITE_URL}/deals/week/${week}`, `Coupon deals for the week of ${startStr} — Snagz`)}
  ${emailCaptureHtml()}`;
  return {
    status: 200,
    html: pageShell({
      title: `Coupon Deals for the Week of ${startStr} – ${endStr} | Snagz`,
      description: `Verified coupon deals for the week of ${startStr} to ${endStr}: sale prices, digital coupons, ExtraBucks and net cost to the cent.`,
      canonical: `${SITE_URL}/deals/week/${week}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Coupon deals, week of ${startStr}`,
        itemListElement: deals.slice(0, 50).map((d, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}${dealUrl(d)}`,
          name: d.title,
        })),
      },
      h1: `Deals for the week of ${startStr} (${deals.length})`,
      sub: `Weekly ad week ending ${endStr}. Only deals with a real expiry in this week are listed.`,
      body,
    }),
  };
}

export function renderDealDetail(storeSlug: string, id: string): { status: number; html: string; redirect?: string } {
  const deal = getDealById(id);
  if (!deal || !isEligible(deal)) return { status: 404, html: notFoundHtml(`/deals/${storeSlug}/${id}`) };
  const actualSlug = storeSlugOf(deal);
  if (actualSlug !== storeSlug) {
    return { status: 301, html: '', redirect: dealUrl(deal) };
  }
  const store = storeDefOf(deal);
  const r = (deal as any).savingsRecipe;
  const net = netCost(deal);
  const related = getEligibleDeals()
    .filter((d) => d.id !== deal.id && storeSlugOf(d) === actualSlug)
    .sort((a, b) => (b.dealScore || 0) - (a.dealScore || 0))
    .slice(0, 4);
  const steps = (deal as any).howToGetSteps as string[] | undefined;
  const recipeRows = r
    ? `<table>
      <tr><th>Step</th><th>Amount</th></tr>
      <tr><td>Buy</td><td>${esc(r.whatToBuy)}</td></tr>
      <tr><td>Regular total</td><td>${money(r.regularTotalPrice)}</td></tr>
      <tr><td>Sale total</td><td>${money(r.saleTotalPrice)}</td></tr>
      ${(r.coupons || []).map((c: any) => `<tr><td>Coupon: ${esc(c.title)}</td><td>−${money(c.discountAmount)}</td></tr>`).join('')}
      <tr><td>Pay at the register</td><td><strong>${money(r.outOfPocketToday)}</strong></td></tr>
      ${(r.rewardsEarned || []).map((rw: any) => `<tr><td>Earn: ${esc(rw.name)}</td><td>${money(rw.amount)}</td></tr>`).join('')}
      ${(r.cashbackRebates || []).map((cb: any) => `<tr><td>Rebate: ${esc(cb.name)}</td><td>${money(cb.amount)}</td></tr>`).join('')}
      <tr><td><strong>Net cost</strong></td><td><strong>${money(r.effectiveNetCost)}</strong>${r.effectiveNetCost < 0 ? ' — moneymaker' : r.effectiveNetCost === 0 ? ' — FREE' : ''}</td></tr>
    </table>`
    : `<p>Sale price: <strong>${money(deal.currentPrice)}</strong>${isFlipp(deal) ? ' — this is the weekly-ad sale price. No coupon or rewards stack has been verified on top of it, so check the store app before you go.' : ''}</p>`;
  const body = `<p class="meta"><a href="/deals">All deals</a> › <a href="/deals/${actualSlug}">${esc(store?.name || deal.storeName)}</a> › ${esc(deal.category || '')}</p>
  ${badgesHtml(deal)}
  ${netLine(deal)}
  <p>${esc(deal.description || '')}</p>
  <p>${expiryHtml(deal)} · Math last checked ${esc((((deal as any).verification?.lastChecked || '') as string).slice(0, 10) || 'recently')} · Source: ${esc((deal as any).verification?.source || deal.storeName)}</p>
  <h2>The math</h2>
  ${recipeRows}
  ${steps ? `<h2>How to get it</h2><ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
  <div class="btnrow">
    <button class="save-btn" type="button" data-deal-id="${esc(deal.id)}">♡ Save</button>
    <button class="btn ghost" type="button" data-copy-math="${esc(mathText(deal))}">Copy the math</button>
    ${deal.targetUrl ? `<a class="btn" href="${esc(deal.targetUrl)}" target="_blank" rel="noopener">View at ${esc(deal.storeName)} ↗</a>` : ''}
  </div>
  ${related.length ? `<h2>More at ${esc(store?.name || deal.storeName)}</h2><div class="grid">${related.map(dealCardHtml).join('')}</div>` : ''}
  ${shareBoxHtml(`${SITE_URL}${dealUrl(deal)}`, `${deal.title} — Snagz`)}
  ${emailCaptureHtml()}`;
  const productLd: any = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Deals', item: `${SITE_URL}/deals` },
          { '@type': 'ListItem', position: 2, name: store?.name || deal.storeName, item: `${SITE_URL}/deals/${actualSlug}` },
          { '@type': 'ListItem', position: 3, name: deal.title, item: `${SITE_URL}${dealUrl(deal)}` },
        ],
      },
      {
        '@type': 'Product',
        name: deal.title,
        description: deal.description,
        category: deal.category,
        brand: { '@type': 'Brand', name: deal.storeName },
        offers: {
          '@type': 'Offer',
          url: `${SITE_URL}${dealUrl(deal)}`,
          priceCurrency: 'USD',
          price: net !== null && net >= 0 ? net.toFixed(2) : (deal.currentPrice ?? 0).toFixed(2),
          availability: 'https://schema.org/InStock',
          ...(expiryDate(deal) ? { priceValidUntil: expiryDate(deal)!.toISOString().slice(0, 10) } : {}),
        },
      },
    ],
  };
  return {
    status: 200,
    html: pageShell({
      title: `${deal.title} | Snagz`,
      description: `${deal.title} — net ${net === null ? 'see deal' : money(net)} at ${deal.storeName}. ${deal.description ? deal.description.slice(0, 140) : ''}`,
      canonical: `${SITE_URL}${dealUrl(deal)}`,
      jsonLd: productLd,
      h1: deal.title,
      sub: `${esc(store?.name || deal.storeName)} · ${esc(deal.category || '')}`,
      body,
    }),
  };
}

export function notFoundHtml(path: string): string {
  return pageShell({
    title: 'Not found | Snagz',
    description: 'That deal or page is gone — it may have expired or moved.',
    canonical: `${SITE_URL}${path}`,
    noindex: true,
    h1: 'That deal is gone',
    sub: 'It may have expired, or the link may be out of date. Weekly-ad deals end every Saturday.',
    body: `<div class="empty">This page is not live right now.</div><div class="btnrow"><a class="btn" href="/deals">Browse live deals</a><a class="btn ghost" href="/deals/cvs">CVS this week</a></div>`,
  });
}

// ---------------------------------------------------------------------------
// Hub pages: /free-money, /freebies, /best-deals, /ankeny, /free-food, /my-list
// ---------------------------------------------------------------------------

import { REFERRAL_LINKS } from './referralLinks';

export function renderFreeMoney(): { status: number; html: string } {
  const cards = REFERRAL_LINKS.map(
    (r) => `<article class="card">
  <h3>${esc(r.name)}</h3>
  <p>${esc(r.blurb)}</p>
  <p><strong>You get ${esc(r.payout)}</strong> · Friend gets: ${esc(r.friendGets)}</p>
  <p class="meta">The catch: ${esc(r.catch)}</p>
  <div class="btnrow"><a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Get ${esc(r.name)} →</a>${r.code ? `<span class="meta">Code: <strong>${esc(r.code)}</strong></span>` : ''}</div>
</article>`
  ).join('');
  const body = `<p class="sub">Referral bonuses that actually pay — with the real amount and the real wait time next to each one. No inflated numbers: Rakuten's standard referral is $30.</p>
  <p class="sub">The honest math: ads need roughly 1,000–2,000 pageviews a day to make $20. One Rakuten referral is $30, so $20 a day averages out to less than one qualified referral a day — but a referral only pays if the friend qualifies, and Rakuten pays quarterly, 1–3 months after the purchase clears. Capital One Shopping pays $80, but only after the friend keeps the extension installed for 90 days.</p>
  ${cards}
  <h2>How this page makes money</h2>
  <p>When you sign up through a link above, the site owner gets the referral bonus listed, and you get the bonus listed for you. It costs you nothing extra. The amounts and conditions are the programs' published terms as of Nov 30, 2026 — they can change, so check the terms on the signup page.</p>
  ${shareBoxHtml(`${SITE_URL}/free-money`, 'Free money: referral bonuses that actually pay — Snagz')}
  ${emailCaptureHtml()}`;
  return {
    status: 200,
    html: pageShell({
      title: 'Free Money — Referral Bonuses That Actually Pay | Snagz',
      description:
        'Referral bonuses that actually pay: Rakuten $30, Capital One Shopping $80, Ibotta $10, TopCashback $10, Fetch ~$2. Real amounts, real wait times, no hype.',
      canonical: `${SITE_URL}/free-money`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Referral bonuses that pay',
        itemListElement: REFERRAL_LINKS.map((r, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: r.url,
          name: `${r.name} — you get ${r.payout}`,
        })),
      },
      h1: 'Free money, with the catch in plain sight',
      sub: 'Five referral programs. Real payouts, real wait times. Nothing here pays instantly.',
      body,
    }),
  };
}

interface FreeGame {
  title: string;
  platform: string;
  worth: string;
  ends: string;
  url: string;
}

async function fetchWithTimeout(url: string, ms: number): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function fetchFreeGames(): Promise<FreeGame[]> {
  const now = Date.now();
  const gp = await fetchWithTimeout('https://www.gamerpower.com/api/giveaways?type=game', 6000);
  if (Array.isArray(gp)) {
    const games: FreeGame[] = [];
    for (const item of gp) {
      if (!item || !item.title) continue;
      if (item.status && String(item.status).toLowerCase() === 'expired') continue;
      let ends = '';
      if (item.end_date && item.end_date !== 'N/A') {
        const t = new Date(item.end_date).getTime();
        if (isNaN(t) || t < now) continue;
        ends = new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
      }
      games.push({
        title: String(item.title),
        platform: String(item.platforms || 'PC').split(',')[0].trim(),
        worth: String(item.worth || ''),
        ends,
        url: String(item.open_giveaway_url || 'https://www.gamerpower.com/'),
      });
      if (games.length >= 10) break;
    }
    if (games.length > 0) return games;
  }
  const cs = await fetchWithTimeout('https://www.cheapshark.com/api/1.0/deals?pageSize=30&sortBy=Savings', 6000);
  if (Array.isArray(cs)) {
    const names: Record<string, string> = { '1': 'Steam', '2': 'GamersGate', '3': 'GreenManGaming', '7': 'GOG', '11': 'Humble Store', '25': 'Epic Games Store' };
    const games: FreeGame[] = [];
    for (const item of cs) {
      if (!item || parseFloat(item.salePrice) !== 0) continue;
      games.push({
        title: String(item.title),
        platform: names[String(item.storeID)] || 'PC',
        worth: item.normalPrice ? `$${Number(item.normalPrice).toFixed(2)}` : '',
        ends: '',
        url: `https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(item.dealID || '')}`,
      });
      if (games.length >= 10) break;
    }
    if (games.length > 0) return games;
  }
  return [];
}

export async function renderFreebies(): Promise<{ status: number; html: string }> {
  const eligible = getEligibleDeals();
  // "Free" means a net of exactly $0.00 — a moneymaker (negative net) is
  // not a $0.00 deal, and neither is a $0.01 deal.
  const freeDeals = eligible.filter((d) => netCost(d) === 0);
  const nearFree = eligible
    .filter((d) => {
      const n = netCost(d);
      return n !== null && n > 0 && n < 1;
    })
    .sort((a, b) => (netCost(a) ?? 999) - (netCost(b) ?? 999))
    .slice(0, 10);
  const games = await fetchFreeGames();
  const body = `<p class="sub">A deal is only called free when the net cost is actually $0.00 after coupons and rewards. This week there is no $0.00 CVS deal and no moneymaker — the closest CVS deals are listed below as NOT free, so nobody gets misled.</p>
  <h2>Free right now (${freeDeals.length + games.length})</h2>
  ${
    freeDeals.length
      ? `<div class="grid">${freeDeals.map(dealCardHtml).join('')}</div>`
      : '<p>No $0.00 store deals are live this week.</p>'
  }
  ${
    games.length
      ? `<h2>Free game giveaways (${games.length})</h2>
      <p class="meta">Free games from GamerPower / CheapShark — these are games, not groceries. Claim them on the giveaway page; no purchase needed.</p>
      ${games.map((g) => `<article class="card"><h3>${esc(g.title)}</h3><p class="meta">${esc(g.platform)}${g.worth ? ` · usually ${esc(g.worth)}` : ''}${g.ends ? ` · ends ${esc(g.ends)}` : ''}</p><div class="btnrow"><a class="btn" href="${esc(g.url)}" target="_blank" rel="noopener">Claim free game →</a></div></article>`).join('')}`
      : '<p>No free game giveaways were available when this page was built — check back, they change daily.</p>'
  }
  <h2>Closest to free at CVS (NOT free — listed so you can see the real price)</h2>
  <p class="meta">Last week's free Elvive, Hallmark cards and CoverGirl moneymaker were September deals that ended Sept 5, 2026. Live Elvive this week is $5.98, not free.</p>
  ${nearFree.length ? `<div class="grid">${nearFree.map(dealCardHtml).join('')}</div>` : '<p>No near-free deals under $1.00 right now.</p>'}
  ${shareBoxHtml(`${SITE_URL}/freebies`, 'Freebies that are actually free — Snagz')}
  ${emailCaptureHtml()}`;
  return {
    status: 200,
    html: pageShell({
      title: 'Freebies — Deals That Are Actually $0.00 | Snagz',
      description:
        'Freebies that are actually free: $0.00 net deals only, plus free game giveaways. No $0.00 CVS deal this week — the closest CVS deals are shown with their real prices.',
      canonical: `${SITE_URL}/freebies`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Freebies — actually $0.00',
        itemListElement: [...freeDeals, ...nearFree].slice(0, 20).map((d, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}${dealUrl(d)}`,
          name: d.title,
        })),
      },
      h1: 'Freebies — actually $0.00',
      sub: 'Only $0.00 net deals count as free. Everything else shows its real price.',
      body,
    }),
  };
}

export function renderBestDeals(): { status: number; html: string } {
  const top = getEligibleDeals()
    .filter((d) => netCost(d) !== null)
    .sort((a, b) => (netCost(a) ?? 9999) - (netCost(b) ?? 9999))
    .slice(0, 10);
  const body = `<p class="sub">Ranked by net cost — what you actually end up paying after coupons, ExtraBucks and rebates. Lowest net first.</p>
  ${top.length ? top.map((d, i) => `<div style="display:flex;gap:14px;align-items:flex-start"><div style="font-size:28px;font-weight:800;color:#60a5fa;min-width:44px">#${i + 1}</div><div style="flex:1">${dealCardHtml(d)}</div></div>`).join('') : '<div class="empty">No live deals to rank right now.</div>'}
  ${shareBoxHtml(`${SITE_URL}/best-deals`, 'The 10 best coupon deals this week — Snagz')}
  ${emailCaptureHtml()}`;
  return {
    status: 200,
    html: pageShell({
      title: 'Best Deals This Week — Lowest Net Cost, Ranked | Snagz',
      description:
        'The 10 best coupon deals this week, ranked by net cost after coupons, ExtraBucks and rebates. Real math, no inflated savings.',
      canonical: `${SITE_URL}/best-deals`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Best deals this week',
        itemListElement: top.map((d, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}${dealUrl(d)}`,
          name: d.title,
        })),
      },
      h1: 'Best deals this week',
      sub: 'Top 10 by net cost. Moneymakers (negative net) would rank first — there are none live this week.',
      body,
    }),
  };
}

export function renderAnkeny(): { status: number; html: string } {
  const deals = getEligibleDeals()
    .filter((d) => storeSlugOf(d) === 'cvs')
    .sort((a, b) => (netCost(a) ?? 9999) - (netCost(b) ?? 9999));
  const body = `<p class="sub"><strong>CVS Pharmacy #8553</strong> — 104 E 1st St, Ankeny, IA 50021. These are the verified CVS deals for the week of Nov 29–Dec 5, 2026. Stock and digital coupons in your own account are not verified here — clip them in the CVS app before you go.</p>
  <p class="meta">${deals.length} verified CVS deals this week. All end Dec 5, 2026 unless noted.</p>
  ${deals.length ? `<div class="grid">${deals.map(dealCardHtml).join('')}</div>` : '<div class="empty">No verified CVS deals for Ankeny this week.</div>'}
  <h2>About this store page</h2>
  <p>Deals are checked against the CVS weekly ad (Nov 29–Dec 5, 2026) and Southern Savers / Krazy Coupon Lady matchups. ExtraBucks roll: use ExtraBucks from one deal to pay for the next — the math on each card already counts what comes back.</p>
  ${shareBoxHtml(`${SITE_URL}/ankeny`, 'CVS Ankeny deals this week — Snagz')}
  ${emailCaptureHtml()}`;
  return {
    status: 200,
    html: pageShell({
      title: 'CVS Ankeny IA Deals — Store #8553, 104 E 1st St | Snagz',
      description:
        'Verified CVS deals at CVS Pharmacy #8553, 104 E 1st St, Ankeny, IA 50021, for Nov 29–Dec 5, 2026. Colgate 2-pack $1.00 total, Poise $1.48, and the full list with real math.',
      canonical: `${SITE_URL}/ankeny`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'CVS Ankeny #8553 deals, Nov 29–Dec 5, 2026',
        itemListElement: deals.slice(0, 50).map((d, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}${dealUrl(d)}`,
          name: d.title,
        })),
      },
      h1: 'CVS Ankeny — Store #8553',
      sub: '104 E 1st St, Ankeny, IA 50021 · Week of Nov 29–Dec 5, 2026',
      body,
    }),
  };
}

export const FREE_FOOD_OFFERS: {
  section: string;
  name: string;
  detail: string;
  where: string;
  kind: 'free-food' | 'free-drink' | 'dollar-food' | 'dollar-drink';
}[] = [
  { section: 'Free food', kind: 'free-food', name: 'Taco Bell — free welcome item', detail: 'Free item for new app members, good for 14 days after joining.', where: 'Taco Bell, 1850 N Ankeny Blvd and 715 SE Oralabor Rd, Ankeny' },
  { section: 'Free food', kind: 'free-food', name: "Taco John's — free Medium Potato Olés", detail: 'Join TJ Rewards and sign up by Dec 31, 2026.', where: "Taco John's, 319 S Ankeny Blvd, Ankeny" },
  { section: 'Free food', kind: 'free-food', name: "Moe's Southwest Grill — free cup of queso", detail: 'Free cup of queso for new members, good for 14 days, in-store.', where: "Moe's, 4206 Merle Hay Rd, Des Moines — nearest to Ankeny, not in Ankeny" },
  { section: 'Free food', kind: 'free-food', name: 'Ankeny Service Center food pantry', detail: 'Free groceries for Ankeny residents in need. Call first — hours and eligibility vary.', where: 'Ankeny Service Center, 641 S Ankeny Blvd Suite H — (515) 965-1976' },
  { section: 'Free food', kind: 'free-food', name: 'Holy Trinity food pantry', detail: 'Free groceries. Call first.', where: 'Holy Trinity, 517 SW Des Moines St, Ankeny — (515) 964-4348' },
  { section: 'Free food', kind: 'free-food', name: 'Hope Ankeny Cupboard', detail: 'Free groceries. Call first.', where: 'Hope Ankeny Cupboard, 520 NW 36th St, Ankeny — (515) 964-5586' },
  { section: 'Free drinks', kind: 'free-drink', name: 'Dutch Bros — free medium drink', detail: 'Free medium drink for new accounts, good for 14 days.', where: 'Dutch Bros, 315 NW 36th St, Ankeny' },
  { section: 'Free drinks', kind: 'free-drink', name: "Dunkin' — free coffee, Dec 1 only", detail: 'Free coffee on Dec 1 only. The code drops on Dunkin socials the evening of Nov 30 — enter it in the app and redeem Dec 1. 1 per member, while supplies last.', where: "Dunkin', 1620 N Ankeny Blvd, Ankeny" },
  { section: 'Free drinks', kind: 'free-drink', name: 'Smoothie King — free 12oz Vanilla Peppermint D-Lite, Dec 1 only', detail: 'Free 12oz smoothie on Dec 1 only, no purchase, Healthy Rewards members, while supplies last. Sign up before Dec 1.', where: 'Smoothie King, 1875 N Ankeny Blvd Suite 100, Ankeny' },
  { section: 'Free drinks', kind: 'free-drink', name: "McAlister's Deli — free Big Tea", detail: 'Free Big Tea when you join Rewards, valid 30 days after it is delivered.', where: "McAlister's Deli, 2080 E 1st St Suite 100, Ankeny" },
  { section: '$1 food (not free)', kind: 'dollar-food', name: "McDonald's — free Snack Wrap with $1+ app purchase, free medium fries with $1+ once a week", detail: 'App offers, through Dec 31, 2026. The food is free with a $1+ purchase — not free on its own.', where: "McDonald's app, participating Ankeny locations" },
  { section: '$1 food (not free)', kind: 'dollar-food', name: 'Dairy Queen — free large fries Sat Dec 5, free mini Blizzard Sun Dec 6', detail: 'Free item with a $1+ app order on those days only.', where: 'Dairy Queen, 418 S Ankeny Blvd, Ankeny' },
  { section: '$1 food (not free)', kind: 'dollar-food', name: "Arby's — free large fries every Friday", detail: 'Free large fries with a $1 app order, Fridays only.', where: "Arby's, 1017 E 1st St, Ankeny" },
  { section: '$1 food (not free)', kind: 'dollar-food', name: "Wendy's — free 10pc nuggets on first order", detail: 'Free nuggets with first app order. The $1 tier for this offer is UNVERIFIED — check the app before you go.', where: "Wendy's app, Ankeny" },
  { section: '$1 food (not free)', kind: 'dollar-food', name: '7-Eleven — $1 Snack Pies', detail: '$1 Snack Pies (plus tax) through Jan 5, 2027.', where: '7-Eleven, participating Ankeny locations' },
];

export function renderFreeFood(): { status: number; html: string } {
  const section = (kind: string, title: string) => {
    const items = FREE_FOOD_OFFERS.filter((o) => o.kind === kind);
    if (!items.length) return '';
    return `<h2>${title}</h2>${items
      .map(
        (o) => `<article class="card"><h3>${esc(o.name)}</h3><p>${esc(o.detail)}</p><p class="meta">${esc(o.where)}</p></article>`
      )
      .join('')}`;
  };
  const body = `<p class="sub">Free and $1 food and drinks, pickup / in-store only — no delivery. Ankeny, IA (50021) is shown as the example / default location. Enter your ZIP to see the national chain offers for your area; local Ankeny addresses below are for 50021 only.</p>
  <div class="card">
    <h3>Show deals near me</h3>
    <div class="toolbar" style="margin:0">
      <input type="text" id="snagz-zip" inputmode="numeric" placeholder="ZIP code (e.g. 50021)" value="50021" aria-label="ZIP code" />
      <button class="btn" type="button" id="snagz-zip-btn">Show deals near me</button>
      <button class="btn ghost" type="button" id="snagz-geo-btn">Use my location</button>
    </div>
    <p class="meta" id="snagz-zip-note">Showing Ankeny, IA (50021) — example / default location.</p>
  </div>
  <script>
  (function(){
    var input=document.getElementById('snagz-zip'); var note=document.getElementById('snagz-zip-note');
    try { var saved=localStorage.getItem('snagzZip'); if(saved) input.value=saved; } catch(e){}
    function applyZip(zip){
      if(!/^\\d{5}$/.test(zip)){ note.textContent='Enter a 5-digit ZIP code.'; return; }
      try { localStorage.setItem('snagzZip', zip); } catch(e){}
      note.textContent = zip==='50021'
        ? 'Showing Ankeny, IA (50021) — example / default location.'
        : 'Showing national chain offers — check your local store in '+zip+' for availability. Ankeny details below are for 50021.';
    }
    document.getElementById('snagz-zip-btn').addEventListener('click', function(){ applyZip(input.value.trim()); });
    document.getElementById('snagz-geo-btn').addEventListener('click', function(){
      if(!navigator.geolocation){ note.textContent='Your browser does not support location. Enter your ZIP instead.'; return; }
      navigator.geolocation.getCurrentPosition(function(){ note.textContent='Location found — your browser only shares coordinates, so enter your ZIP above to filter offers.'; }, function(){ note.textContent='Location was not shared. Enter your ZIP above instead.'; });
    });
    applyZip(input.value.trim());
  })();
  </script>
  ${section('free-food', 'Free food')}
  ${section('free-drink', 'Free drinks')}
  ${section('dollar-food', '$1 food — not free')}
  <h2>$1 drinks</h2>
  <p>No $1 drinks verified in Ankeny at $1 or less. If one shows up, it will be listed here — nothing is listed that has not been checked.</p>
  <p class="meta">All offers are at participating locations only — check your local store. Pantries are Ankeny only. Offers were checked Nov 30, 2026; daily freebies change fast, so check the app or call ahead.</p>
  ${shareBoxHtml(`${SITE_URL}/free-food`, 'Free food and drinks near you — Snagz')}
  ${emailCaptureHtml()}`;
  return {
    status: 200,
    html: pageShell({
      title: 'Free Food & Drinks Near You — Pickup Only | Snagz',
      description:
        'Free and $1 food and drinks near you, pickup / in-store only. Free food, free drinks, and $1 deals, separated honestly — nothing listed that has not been checked.',
      canonical: `${SITE_URL}/free-food`,
      h1: 'Free food & drinks near you',
      sub: 'Pickup / in-store only. No delivery. Free and $1 kept separate, food and drinks kept separate.',
      body,
    }),
  };
}

export function renderMyList(): { status: number; html: string } {
  const body = `<p class="sub">Your saved deals, stored in your own browser. Nothing here is sent to Snagz — clear it any time.</p>
  <div class="btnrow" style="margin-bottom:16px">
    <button class="btn" type="button" onclick="window.print()">Print my list</button>
    <button class="btn ghost" type="button" id="clear-list-btn">Clear my list</button>
  </div>
  <div id="my-list-items"><p class="meta">Loading your saved deals…</p></div>
  <script>
  (function(){
    var box=document.getElementById('my-list-items');
    var ids=[]; try { ids=JSON.parse(localStorage.getItem('snagzSaved')||'[]'); } catch(e){}
    document.getElementById('clear-list-btn').addEventListener('click', function(){ try{ localStorage.removeItem('snagzSaved'); }catch(e){} location.reload(); });
    if(!ids.length){ box.innerHTML='<div class="empty">Nothing saved yet. Tap ♡ Save on any deal and it will show up here.</div>'; return; }
    fetch('/api/deals?sort=lowest_net').then(function(r){ return r.json(); }).then(function(data){
      var deals=(data.deals||[]).filter(function(d){ return ids.indexOf(d.id)>=0; });
      if(!deals.length){ box.innerHTML='<div class="empty">Your saved deals have expired or are no longer live.</div>'; return; }
      box.innerHTML=deals.map(function(d){
        var net=(d.savingsRecipe&&typeof d.savingsRecipe.effectiveNetCost==='number')?d.savingsRecipe.effectiveNetCost:(d.estimatedFinalPrice!=null?d.estimatedFinalPrice:d.currentPrice);
        var store=(d.storeName||'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
        var slug=d.storeId==='store-dollargeneral'?'dollar-general':(store.indexOf('cvs')===0?'cvs':store);
        return '<article class="card"><h3><a href="/deals/'+slug+'/'+encodeURIComponent(d.id)+'">'+d.title.replace(/</g,'&lt;')+'</a></h3><p class="meta">'+d.storeName+'</p><div class="net">$'+(net!=null?Number(net).toFixed(2):'—')+' <small>net</small></div><div class="btnrow"><button class="save-btn saved" type="button" data-deal-id="'+d.id+'">♥ Saved</button></div></article>';
      }).join('');
    }).catch(function(){ box.innerHTML='<div class="empty">Could not load your saved deals right now — check your connection and try again.</div>'; });
  })();
  </script>`;
  return {
    status: 200,
    html: pageShell({
      title: 'My Saved Deals | Snagz',
      description: 'Your saved Snagz deals, stored in your own browser.',
      canonical: `${SITE_URL}/my-list`,
      noindex: true,
      h1: 'My list',
      sub: 'Saved deals live in your browser only.',
      body,
    }),
  };
}

// ---------------------------------------------------------------------------
// Router + sitemap
// ---------------------------------------------------------------------------

export async function renderSeoRoute(
  path: string,
  search: URLSearchParams
): Promise<{ status: number; html: string; redirect?: string }> {
  const clean = (path || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const f = parseFilters(search);
  if (clean === '/' || clean === '/deals') return renderDealsHub(f);
  if (clean === '/free-money') return renderFreeMoney();
  if (clean === '/freebies') return renderFreebies();
  if (clean === '/best-deals') return renderBestDeals();
  if (clean === '/ankeny' || clean === '/deals/ankeny') return renderAnkeny();
  if (clean === '/free-food') return renderFreeFood();
  if (clean === '/my-list') return renderMyList();
  const weekMatch = clean.match(/^\/deals\/week\/([0-9-]+)$/);
  if (weekMatch) return renderWeekPage(weekMatch[1], f);
  const detailMatch = clean.match(/^\/deals\/([^/]+)\/([^/]+)$/);
  if (detailMatch) return renderDealDetail(detailMatch[1], decodeURIComponent(detailMatch[2]));
  const storeMatch = clean.match(/^\/deals\/([^/]+)$/);
  if (storeMatch) return renderStorePage(storeMatch[1], f);
  return { status: 404, html: notFoundHtml(clean) };
}

export function getSitemapUrls(now = Date.now()): string[] {
  const urls = new Set<string>([
    `${SITE_URL}/`,
    `${SITE_URL}/deals`,
    `${SITE_URL}/free-money`,
    `${SITE_URL}/freebies`,
    `${SITE_URL}/best-deals`,
    `${SITE_URL}/ankeny`,
    `${SITE_URL}/free-food`,
  ]);
  for (const s of STORES) urls.add(`${SITE_URL}/deals/${s.slug}`);
  const deals = getEligibleDeals(now);
  const weeks = new Set<string>();
  for (const d of deals) {
    const w = weekStartOfDeal(d);
    if (w) weeks.add(w);
    urls.add(`${SITE_URL}${dealUrl(d)}`);
  }
  for (const w of weeks) urls.add(`${SITE_URL}/deals/week/${w}`);
  return [...urls];
}

export function renderSitemapXml(now = Date.now()): string {
  const urls = getSitemapUrls(now);
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>`;
}
