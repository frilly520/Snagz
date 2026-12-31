/**
 * Shared parsing helpers for the editorial matchup / deal-roundup RSS
 * collectors (Southern Savers, Hip2Save, Money Saving Mom, DealNews).
 *
 * Ground rules — nothing is invented here:
 * - Prices come only from the source's own text (title, excerpt, or the
 *   linked article). If no price is found, the item is skipped.
 * - Expiry dates come only from a date the source itself prints
 *   ("ends 12/12", "Through December 6th", ...). If no date is found,
 *   the deal carries NO expiry — it is never fabricated.
 * - Store names come from the feed (per-store feeds) or from a keyword
 *   in the source text.
 */

const MONTHS: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11
};

/** Strip HTML tags and decode entities (named + numeric) to plain text. */
export function stripHtml(html: string): string {
  return (html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = parseInt(code, 10);
      return n > 31 && n < 0x10ffff ? String.fromCharCode(n) : ' ';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, code) => {
      const n = parseInt(code, 16);
      return n > 31 && n < 0x10ffff ? String.fromCharCode(n) : ' ';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First $ amount in the text, e.g. "$1.99" -> 1.99. */
export function extractFirstPrice(text: string): number | undefined {
  const m = text.match(/\$(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)/);
  if (!m) return undefined;
  const v = parseFloat(m[1].replace(/,/g, ''));
  return Number.isFinite(v) ? v : undefined;
}

/**
 * The source's own regular / was price, from patterns like
 * "(Reg. $129+)", "reg. $74.98", "was $19.99", "That's $109 off".
 * Returns undefined when the source gives no regular price.
 */
export function extractRegPrice(text: string, salePrice?: number): number | undefined {
  const reg = text.match(/(?:reg\.?|regular(?:ly)?|was|orig(?:inal)?(?:ly)?|list)\s*\$(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i);
  if (reg) {
    const v = parseFloat(reg[1].replace(/,/g, ''));
    if (Number.isFinite(v) && (salePrice === undefined || v > salePrice)) return v;
  }
  if (salePrice !== undefined) {
    const off = text.match(/that'?s\s*\$(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*off/i);
    if (off) {
      const v = salePrice + parseFloat(off[1].replace(/,/g, ''));
      if (Number.isFinite(v) && v > salePrice) return Math.round(v * 100) / 100;
    }
  }
  return undefined;
}

function dateFromParts(month: number, day: number, now: Date): string | null {
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  let year = now.getUTCFullYear();
  let d = new Date(Date.UTC(year, month, day, 23, 59, 59));
  // A month/day already past this year belongs to next year (e.g. a
  // January end-date printed in December). A date more than 60 days in
  // the past is not a live deal date at all.
  if (d.getTime() < now.getTime() - 60 * 24 * 60 * 60 * 1000) {
    d = new Date(Date.UTC(year + 1, month, day, 23, 59, 59));
  }
  if (d.getTime() < now.getTime()) return null;
  return d.toISOString();
}

/**
 * The first real end date the source prints, or null when the source
 * prints none. Patterns handled (all source text, never fabricated):
 * "(ends 12/12)", "ends Dec 12", "Through December 6th",
 * "valid through 12/5/2026", "expires Dec 5, 2026".
 */
export function extractExpiryDate(text: string, now: Date = new Date()): string | null {
  const monthNames = Object.keys(MONTHS).join('|');
  const patterns: RegExp[] = [
    // (ends 12/12) / ends 12/12/2026 / valid through 12/5
    /(?:ends?|expires?|valid (?:through|thru|until)|through|thru|until)\s*\(?\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i,
    // ends Dec 12 / Through December 6th / expires Dec 5, 2026
    /(?:ends?|expires?|valid (?:through|thru|until)|through|thru|until)\s*\(?\s*([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?/i
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    if (/^\d+$/.test(m[1])) {
      const month = parseInt(m[1], 10) - 1;
      const day = parseInt(m[2], 10);
      const explicitYear = m[3] ? parseInt(m[3].length === 2 ? `20${m[3]}` : m[3], 10) : undefined;
      if (explicitYear) {
        const d = new Date(Date.UTC(explicitYear, month, day, 23, 59, 59));
        if (!Number.isNaN(d.getTime()) && d.getTime() > now.getTime()) return d.toISOString();
        continue;
      }
      const out = dateFromParts(month, day, now);
      if (out) return out;
    } else {
      const month = MONTHS[m[1].toLowerCase()];
      if (month === undefined) continue;
      const day = parseInt(m[2], 10);
      const explicitYear = m[3] ? parseInt(m[3], 10) : undefined;
      if (explicitYear) {
        const d = new Date(Date.UTC(explicitYear, month, day, 23, 59, 59));
        if (!Number.isNaN(d.getTime()) && d.getTime() > now.getTime()) return d.toISOString();
        continue;
      }
      const out = dateFromParts(month, day, now);
      if (out) return out;
    }
  }
  // Bare "(ends 12/12)" without a keyword (Southern Savers uses this).
  const bare = text.match(/\(\s*ends?\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*\)/i);
  if (bare) {
    const out = dateFromParts(parseInt(bare[1], 10) - 1, parseInt(bare[2], 10), now);
    if (out) return out;
  }
  return null;
}

export interface GuessedStore { id: string; name: string; domain: string; logo: string }

const STORE_KEYWORDS: { pattern: RegExp; id: string; name: string; domain: string; logo: string }[] = [
  { pattern: /\bcvs\b/i, id: 'store-cvs', name: 'CVS Pharmacy', domain: 'cvs.com', logo: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bwalgreens\b/i, id: 'store-walgreens', name: 'Walgreens', domain: 'walgreens.com', logo: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\btarget\b/i, id: 'store-target', name: 'Target', domain: 'target.com', logo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bdollar\s*general\b/i, id: 'store-dollargeneral', name: 'Dollar General', domain: 'dollargeneral.com', logo: 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bwalmart\b/i, id: 'store-walmart', name: 'Walmart', domain: 'walmart.com', logo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bamazon\b/i, id: 'store-amazon', name: 'Amazon', domain: 'amazon.com', logo: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bhome\s*depot\b/i, id: 'store-homedepot', name: 'The Home Depot', domain: 'homedepot.com', logo: 'https://images.unsplash.com/photo-1513467535987-fd81bc7d62f8?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bkohl'?s\b/i, id: 'store-kohls', name: "Kohl's", domain: 'kohls.com', logo: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bsephora\b/i, id: 'store-sephora', name: 'Sephora', domain: 'sephora.com', logo: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=120&h=120&q=80' },
  { pattern: /\bstarbucks\b/i, id: 'store-starbucks', name: 'Starbucks', domain: 'starbucks.com', logo: '' },
  { pattern: /\bdunkin/i, id: 'store-dunkin', name: "Dunkin'", domain: 'dunkindonuts.com', logo: '' },
  { pattern: /\bcircle k\b/i, id: 'store-circlek', name: 'Circle K', domain: 'circlek.com', logo: '' },
  { pattern: /\bmacy'?s\b/i, id: 'store-macys', name: "Macy's", domain: 'macys.com', logo: '' },
  { pattern: /\bfamily dollar\b/i, id: 'store-familydollar', name: 'Family Dollar', domain: 'familydollar.com', logo: '' },
  { pattern: /\bdollar tree\b/i, id: 'store-dollartree', name: 'Dollar Tree', domain: 'dollartree.com', logo: '' },
  { pattern: /\baldi\b/i, id: 'store-aldi', name: 'ALDI', domain: 'aldi.us', logo: '' },
  { pattern: /\bhy-?vee\b/i, id: 'store-hyvee', name: 'Hy-Vee', domain: 'hy-vee.com', logo: '' },
  { pattern: /\bmenards\b/i, id: 'store-menards', name: 'Menards', domain: 'menards.com', logo: '' },
  { pattern: /\bkroger\b/i, id: 'store-kroger', name: 'Kroger', domain: 'kroger.com', logo: '' },
  { pattern: /\bjcpenney\b/i, id: 'store-jcpenney', name: 'JCPenney', domain: 'jcpenney.com', logo: '' },
  { pattern: /\bbest buy\b/i, id: 'store-bestbuy', name: 'Best Buy', domain: 'bestbuy.com', logo: '' },
  { pattern: /\blowe'?s\b/i, id: 'store-lowes', name: "Lowe's", domain: 'lowes.com', logo: '' },
  { pattern: /\bpetsmart\b/i, id: 'store-petsmart', name: 'PetSmart', domain: 'petsmart.com', logo: '' },
  { pattern: /\bpetco\b/i, id: 'store-petco', name: 'Petco', domain: 'petco.com', logo: '' },
  { pattern: /\bstaples\b/i, id: 'store-staples', name: 'Staples', domain: 'staples.com', logo: '' },
  { pattern: /\b7-?eleven\b/i, id: 'store-7eleven', name: '7-Eleven', domain: '7-eleven.com', logo: '' },
  { pattern: /\bbath (?:&|and) body/i, id: 'store-bathbody', name: 'Bath & Body Works', domain: 'bathandbodyworks.com', logo: '' },
  { pattern: /\bold navy\b/i, id: 'store-oldnavy', name: 'Old Navy', domain: 'oldnavy.com', logo: '' },
  { pattern: /\bcostco\b/i, id: 'store-costco', name: 'Costco', domain: 'costco.com', logo: '' },
  { pattern: /\bulta\b/i, id: 'store-ulta', name: 'Ulta Beauty', domain: 'ulta.com', logo: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=120&h=120&q=80' }
];

/** Best-effort store from source text; undefined when no store is named. */
export function guessStore(text: string): GuessedStore | undefined {
  const hit = STORE_KEYWORDS.find((s) => s.pattern.test(text));
  return hit ? { id: hit.id, name: hit.name, domain: hit.domain, logo: hit.logo } : undefined;
}

/** Fetch with a hard timeout so one slow source cannot stall ingestion. */
export async function fetchWithTimeout(url: string, ms: number, headers: Record<string, string> = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export const COLLECTOR_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// ---------------------------------------------------------------------------
// Free-offer classification, earn-back math, product-link resolution.
// Added Dec 31, 2026: collectors used to skip any post without a $ price,
// so every FREE / cents / free-after-rewards deal was dropped and the API
// classified all 734 deals NOT_FREE. Nothing here invents a price: pay /
// earn / net come only from amounts the source itself prints.
// ---------------------------------------------------------------------------

import type { FreeClassification } from '../../src/types';

/** Editorial source sites. A deal click must NEVER land on one of these —
 * it goes to the actual product/store offer (user rule Dec 31, 2026). */
export const SOURCE_SITE_HOSTS = [
  'hip2save.com', 'southernsavers.com', 'moneysavingmom.com',
  'freestufffinder.com', 'thekrazycouponlady.com', 'krazycouponlady.com',
  'dealnews.com', 'slickdeals.net', 'dontpayfull.com', 'couponfollow.com',
  'retailmenot.com', 'gamerpower.com', 'cheapshark.com',
];

export function isSourceSiteUrl(url: unknown): boolean {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false;
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    return SOURCE_SITE_HOSTS.some((h) => host === h || host.endsWith('.' + h));
  } catch { return false; }
}

const SEARCH_URLS: Record<string, (q: string) => string> = {
  'cvs.com': (q) => `https://www.cvs.com/search?searchTerm=${q}`,
  'walgreens.com': (q) => `https://www.walgreens.com/store/c/search/product-search.jsp?Ntt=${q}`,
  'target.com': (q) => `https://www.target.com/s?searchTerm=${q}`,
  'walmart.com': (q) => `https://www.walmart.com/search?q=${q}`,
  'dollargeneral.com': (q) => `https://www.dollargeneral.com/search.html?query=${q}`,
  'familydollar.com': (q) => `https://www.familydollar.com/search?query=${q}`,
  'amazon.com': (q) => `https://www.amazon.com/s?k=${q}`,
  'kohls.com': (q) => `https://www.kohls.com/search.jsp?search=${q}`,
  'macys.com': (q) => `https://www.macys.com/shop/featured/${q}`,
  'jcpenney.com': (q) => `https://www.jcpenney.com/s?searchTerm=${q}`,
  'homedepot.com': (q) => `https://www.homedepot.com/s/${q}`,
  'lowes.com': (q) => `https://www.lowes.com/search?searchTerm=${q}`,
  'aldi.us': (q) => `https://www.aldi.us/en/search/?q=${q}`,
  'hy-vee.com': (q) => `https://www.hy-vee.com/search?query=${q}`,
  'menards.com': (q) => `https://www.menards.com/main/search.html?search=${q}`,
  'kroger.com': (q) => `https://www.kroger.com/search?query=${q}`,
  'petsmart.com': (q) => `https://www.petsmart.com/search/?q=${q}`,
  'petco.com': (q) => `https://www.petco.com/shop/SearchDisplay?searchTerm=${q}`,
  'staples.com': (q) => `https://www.staples.com/${q}/directory_${q}`,
  'bestbuy.com': (q) => `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`,
  'ulta.com': (q) => `https://www.ulta.com/search?searchTerm=${q}`,
  'sephora.com': (q) => `https://www.sephora.com/search?keyword=${q}`,
  'starbucks.com': () => 'https://www.starbucks.com/rewards',
  'dunkindonuts.com': () => 'https://www.dunkindonuts.com/en/dd-perks',
  'circlek.com': () => 'https://www.circlek.com/inner-circle',
};

/** Clean a deal title down to a product search query. */
export function productQueryFromTitle(title: string): string {
  return stripHtml(title)
    .replace(/\b(free|only|just|score|get|deal|deals|at|in-store|online|shipped|reg\.?|regularly|was|now|today|this week|with|purchase|coupon|digital|clip|extrabucks|register rewards|walgreens cash|ibotta|fetch|checkout 51|cash ?back|after|rebate|sample|trial|printable)\b/gi, ' ')
    .replace(/\$[0-9]+(?:\.[0-9]{2})?/g, ' ')
    .replace(/[0-9]{1,3}\s*(¢|cents?)/gi, ' ')
    .replace(/[^a-z0-9&'’\- ]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 8)
    .join(' ');
}

/** Retailer product-search URL for a deal — the fallback destination when
 * the source post carries no usable outbound product link. */
export function retailerSearchUrl(storeDomain: string | undefined, title: string): string | null {
  const domain = (storeDomain || '').toLowerCase().replace(/^www\./, '');
  const make = SEARCH_URLS[domain];
  if (!make) return null;
  const q = encodeURIComponent(productQueryFromTitle(title) || title.slice(0, 60));
  return make(q);
}

const JUNK_LINK_HOSTS = /(facebook|instagram|twitter|x\.com|pinterest|youtube|tiktok|google\.|bing\.|gravatar|wordpress|wp\.com|doubleclick|googlesyndication|amazon-adsystem|shareasale.*banner)/i;

/** Outbound (non-source) links from article HTML, best first: links whose
 * anchor text/host looks like the store/product beat generic ones. */
export function extractOutboundLinks(html: string, storeDomain?: string): string[] {
  const out: { url: string; score: number }[] = [];
  const seen = new Set<string>();
  const re = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html || '')) !== null) {
    const url = m[1].replace(/&amp;/g, '&').trim();
    if (!/^https?:\/\//i.test(url) || seen.has(url)) continue;
    if (isSourceSiteUrl(url) || JUNK_LINK_HOSTS.test(url)) continue;
    if (/\.(jpg|jpeg|png|gif|webp|svg|css|js)(\?|$)/i.test(url)) continue;
    seen.add(url);
    const anchor = stripHtml(m[2]).toLowerCase();
    let score = 0;
    try {
      const host = new URL(url).hostname.toLowerCase();
      if (storeDomain && host.includes(storeDomain.replace(/^www\./, ''))) score += 5;
      if (/(go\.|track|redirect|click|affiliate|skim|viglink|sovrn|magik|howl|ltk|shopstyle|rewardstyle)/i.test(url)) score += 2;
    } catch { continue; }
    if (/\b(shop|buy|get|claim|here|deal|offer|print|clip|order|sign up|join|redeem)\b/.test(anchor)) score += 3;
    if (anchor.length > 2 && anchor.length < 80) score += 1;
    out.push({ url, score });
  }
  return out.sort((a, b) => b.score - a.score).map((x) => x.url);
}

/**
 * THE link rule: a deal click lands on the actual product/store offer.
 * Order: best outbound link extracted from the source post -> retailer
 * product search -> store homepage. Never the source article.
 */
export function resolveProductUrl(opts: {
  articleHtml?: string;
  contentHtml?: string;
  storeDomain?: string;
  storeName?: string;
  title: string;
}): string {
  for (const html of [opts.articleHtml, opts.contentHtml]) {
    if (!html) continue;
    const links = extractOutboundLinks(html, opts.storeDomain);
    if (links.length) return links[0];
  }
  const search = retailerSearchUrl(opts.storeDomain, opts.title);
  if (search) return search;
  if (opts.storeDomain && !SOURCE_SITE_HOSTS.includes(opts.storeDomain.replace(/^www\./, ''))) {
    return `https://www.${opts.storeDomain.replace(/^www\./, '')}/`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(`${opts.storeName || ''} ${productQueryFromTitle(opts.title)}`.trim())}`;
}

/** Cents price: "89¢", "99 cents" -> 0.89 / 0.99. */
export function extractCentsPrice(text: string): number | undefined {
  const m = text.match(/\b([0-9]{1,3})\s*(?:¢|cents?\b)/i);
  if (!m) return undefined;
  const v = parseInt(m[1], 10) / 100;
  return v > 0 && v < 10 ? v : undefined;
}

export interface EarnBack { amount: number; provider: string }

/** Delayed value the source prints: ExtraBucks, Register Rewards,
 * Walgreens Cash, Ibotta/Checkout51/Fetch cash back, gift cards. */
export function extractEarnBack(text: string): EarnBack | undefined {
  const patterns: { re: RegExp; provider: string }[] = [
    { re: /(?:get|earn|receive)\s+\$([0-9]+(?:\.[0-9]{2})?)\s+(?:in\s+)?extrabucks/i, provider: 'ExtraBucks' },
    { re: /\$([0-9]+(?:\.[0-9]{2})?)\s+extrabucks/i, provider: 'ExtraBucks' },
    { re: /(?:get|earn|receive)\s+\$([0-9]+(?:\.[0-9]{2})?)\s+(?:in\s+)?register rewards/i, provider: 'Register Rewards' },
    { re: /\$([0-9]+(?:\.[0-9]{2})?)\s+register rewards/i, provider: 'Register Rewards' },
    { re: /(?:get|earn)\s+\$([0-9]+(?:\.[0-9]{2})?)\s+(?:in\s+)?walgreens cash/i, provider: 'Walgreens Cash' },
    { re: /\$([0-9]+(?:\.[0-9]{2})?)\s+walgreens cash/i, provider: 'Walgreens Cash' },
    { re: /\$([0-9]+(?:\.[0-9]{2})?)\s+(?:ibotta|checkout ?51|fetch)\s+(?:cash ?back|rebate|offer)/i, provider: 'Receipt cash back' },
    { re: /(?:ibotta|checkout ?51|fetch)[^$]{0,40}\$([0-9]+(?:\.[0-9]{2})?)\s*(?:cash ?back|back|rebate)?/i, provider: 'Receipt cash back' },
    { re: /\$([0-9]+(?:\.[0-9]{2})?)\s+cash ?back/i, provider: 'Cash back' },
    { re: /(?:get|earn|receive)\s+(?:a\s+)?\$([0-9]+(?:\.[0-9]{2})?)\s+gift ?card/i, provider: 'Gift card' },
    { re: /\$([0-9]+(?:\.[0-9]{2})?)\s+(?:target\s+)?gift ?card/i, provider: 'Gift card' },
  ];
  for (const { re, provider } of patterns) {
    const m = text.match(re);
    if (m) {
      const v = parseFloat(m[1]);
      if (Number.isFinite(v) && v > 0 && v <= 100) return { amount: v, provider };
    }
  }
  return undefined;
}

/** Final/net cost the source itself states: "final cost $0.49", "net FREE",
 * "makes it free", "free after ExtraBucks". */
export function extractFinalCost(text: string): number | undefined {
  const m = text.match(/(?:final cost|net cost|out of pocket|oop|after (?:coupons?|rewards|extrabucks|register rewards|ibotta|rebates?)[^$]{0,30}?)\s*:?\s*(?:only\s+)?\$([0-9]+(?:\.[0-9]{2})?)/i)
    || text.match(/(?:final cost|net)\s*:?\s*(?:free|\$0(?:\.00)?)/i);
  if (m && m[1]) return parseFloat(m[1]);
  if (m) return 0;
  if (/\b(?:makes? it|making it|ends up|net(?:ting)?)\s+(?:completely\s+)?free\b/i.test(text)) return 0;
  if (/\bfree after (?:extrabucks|register rewards|walgreens cash|ibotta|checkout ?51|fetch|rebate|rewards|cash ?back)\b/i.test(text)) return 0;
  if (/\bmoney ?maker\b/i.test(text)) {
    const mm = text.match(/\$([0-9]+(?:\.[0-9]{2})?)\s+money ?maker/i) || text.match(/money ?maker[^$]{0,20}\$([0-9]+(?:\.[0-9]{2})?)/i);
    if (mm) return -parseFloat(mm[1]);
  }
  return undefined;
}

export interface FreeOfferVerdict {
  classification: FreeClassification;
  /** Checkout today when the source states/derives it; undefined = unknown. */
  checkoutToday?: number;
  earnBack?: number;
  earnProvider?: string;
  netCost?: number;
  note: string;
}

const NOT_A_FREEBIE = /\b(printable|declutter|recipe|how to|tips|guide|roundup of|best .* deals|store hours|what time .* close|giveaway winner|sweepstakes winner|habit challenge|tracker|worksheet|free people)\b/i;

/**
 * Classify an editorial post honestly. FREE ($0_FREE) only when checkout
 * today is $0 with no purchase required. Pay-now/earn-later that nets to
 * ~$0 is FREE_AFTER_REWARDS with pay/earn/net — never FREE.
 */
export function classifyFreeOffer(title: string, text: string): FreeOfferVerdict | null {
  const t = stripHtml(title);
  const body = `${t} ${stripHtml(text)}`;
  if (NOT_A_FREEBIE.test(t) && !/\bfree (sample|item|product|coffee|print|photo|munchkins|donut|burger|taco|fries|drink|food)\b/i.test(t)) return null;

  // Cashback amount is not a pay price: "Extra $0.25/gallon cash back"
  // is not a $0.25 item. No checkout price in data -> not a freebie card.
  if (/\bcash ?back\b/i.test(t) && !/\bfree\b/i.test(t)) return null;
  const earn = extractEarnBack(body);
  const finalCost = extractFinalCost(body);
  const titlePrice = extractFirstPrice(t) ?? extractCentsPrice(t);
  const freeInTitle = /\bfree\b/i.test(t) && !/free shipping|free & clear|aluminum free|fluoride-free|gluten.free|sugar.free/i.test(t);
  // Sample/trial/with-purchase evidence must be in the TITLE — body text
  // mentions trials/samples in passing ("try Prime free" link) and
  // misclassified a $59.96 scale as a free trial (Dec 31, 2026).
  const sample = /\b(sample kit|free sample|sample box|freebies? box|registry (?:box|gift bag)|welcome box)\b/i.test(t);
  const trial = (/\btrial\b/i.test(t) && /\bfree\b/i.test(t)) || /\b[0-9]+ (?:free )?(?:months?|weeks?|days?) free\b/i.test(t);
  const withPurchase = /\bfree\b[^.]{0,50}\bwith (?:a |any |your )?(?:purchase|order)\b|\bbuy (?:one|1|two|2)[^,]{0,40}get (?:one|1|a second) free\b|\bbogo\b/i.test(t)
    || (/\bwith purchase\b/i.test(t) && /\bfree\b/i.test(t));
  const freeShippingOnly = /free shipping/i.test(t) && !freeInTitle;

  // Free after rewards/rebate: source says so, or pay - earn nets ~$0.
  if (earn && (finalCost !== undefined && finalCost <= 0.25 || /\bfree after\b/i.test(body))) {
    const pay = titlePrice !== undefined && titlePrice > 0 ? titlePrice : undefined;
    return {
      classification: 'FREE_AFTER_REWARDS',
      checkoutToday: pay,
      earnBack: earn.amount,
      earnProvider: earn.provider,
      netCost: finalCost ?? (pay !== undefined ? Math.round((pay - earn.amount) * 100) / 100 : 0),
      note: `Pay ${pay !== undefined ? '$' + pay.toFixed(2) : 'at checkout'}, earn $${earn.amount.toFixed(2)} ${earn.provider} back — free after rewards, not $0 at checkout.`,
    };
  }
  if (sample && freeInTitle) return { classification: 'FREE_SAMPLE', checkoutToday: 0, netCost: 0, note: 'Free sample — $0, while supplies last. Shipping/registration may apply.' };
  if (trial && freeInTitle) return { classification: 'FREE_TRIAL', checkoutToday: 0, netCost: 0, note: 'Free trial — $0 to start; cancel before it renews or you will be charged.' };
  if (withPurchase && freeInTitle) return { classification: 'FREE_WITH_PURCHASE', note: 'Free only with a qualifying purchase — not $0 on its own.' };
  if (freeInTitle && (titlePrice === undefined || titlePrice === 0)) {
    // Genuine $0 claim in the headline with no price contradicting it.
    return { classification: '$0_FREE', checkoutToday: 0, netCost: 0, note: 'FREE — $0 at checkout per source. App/account may be required; check terms at the store.' };
  }
  if (freeShippingOnly) return { classification: 'FREE_SHIPPING', checkoutToday: titlePrice, note: 'Free shipping only — the item itself is not free.' };
  if (titlePrice !== undefined && titlePrice > 0 && titlePrice < 1) {
    return { classification: 'NEARLY_FREE', checkoutToday: titlePrice, netCost: titlePrice, note: `Nearly free — pay $${titlePrice.toFixed(2)} at checkout.` };
  }
  if (earn && titlePrice !== undefined && titlePrice - earn.amount <= 0.25) {
    return {
      classification: 'FREE_AFTER_REWARDS',
      checkoutToday: titlePrice,
      earnBack: earn.amount,
      earnProvider: earn.provider,
      netCost: Math.round((titlePrice - earn.amount) * 100) / 100,
      note: `Pay $${titlePrice.toFixed(2)}, earn $${earn.amount.toFixed(2)} ${earn.provider} back (net $${(titlePrice - earn.amount).toFixed(2)}).`,
    };
  }
  return null;
}
