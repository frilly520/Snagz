/**
 * dealHonesty — the single honesty layer for every deal Snagz serves.
 *
 * Shared by the server (db/API/SEO/snapshot/AI) and the client fallback so
 * a deal cannot be "live", "verified", "FREE", or high-trust on one surface
 * and dead/unverified on another.
 *
 * Rules enforced here:
 * - Freshness is observed, never manufactured. A deal's observed time is
 *   the timestamp its source actually supplied (verification.lastChecked /
 *   observedAt / createdAt). Nothing in this file re-stamps it.
 * - Dateless deals expire. With no real expirationDate, a deal lives only
 *   for its source TTL after it was observed, then it is dead and pulled.
 *   Seed/static deals with no expiry are never live.
 * - No default trust. Reliability / price-history / community-trust /
 *   confidence scores exist only with explicit evidence attached;
 *   otherwise they are null with an INSUFFICIENT_DATA marker. A deal score
 *   is computed only from prices actually present (discount depth), never
 *   padded with invented reliability/history/trust.
 * - FREE means checkout today is $0. Net-zero after delayed rewards is
 *   "Pay $X, earn $Y back (net $Z)", never FREE.
 * - Affiliate truth: monetized outbound links (affiliate params/networks,
 *   referral links, and Sovrn/VigLink link-rewriting on SEO pages) are
 *   flagged with an accurate disclosure; tags/sub-IDs are preserved.
 * - Promo code + cashback portal: the code-voids-cashback warning is
 *   surfaced in the payload. Portal rates are never invented — a portal
 *   layer exists only when the deal data itself carries one.
 */

export type EvidenceState = 'EVIDENCE' | 'INSUFFICIENT_DATA';

export interface OutboundLink {
  url: string;
  kind: 'affiliate' | 'merchant' | 'source' | 'clip';
  label: string;
  isAffiliateLink: boolean;
  affiliateNetwork?: string;
}

const HOUR = 60 * 60 * 1000;

/** Parse a date value; date-only strings are good through that UTC day. */
export function parseDealDate(raw: unknown, endOfDay = false): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const t = Date.parse(endOfDay ? `${s}T23:59:59.999Z` : `${s}T00:00:00.000Z`);
    return Number.isFinite(t) ? t : null;
  }
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : null;
}

function sourceText(d: any): string {
  return [
    d?.verification?.source,
    d?.sourceName,
    d?.source,
    ...(Array.isArray(d?.tags) ? d.tags : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

/**
 * How long a dateless deal from this source may live after observation.
 * Dated deals are governed by their real expirationDate instead.
 */
export function ttlMsForDeal(d: any): number {
  const src = sourceText(d);
  const id = String(d?.id || '');
  // Static seed / fallback / hardcoded ecosystem records are not a feed:
  // without a real expiry they are never live.
  // Dated seed deals still serve until their expiry (handled by caller);
  // this TTL only bounds dateless ones. A seed record citing a blog as
  // its source is still a static record, not a live feed observation.
  if (/^(kcl-|koupons-|deal-cvs-|ss-|engine-seed)/.test(id) && !/coupon engine/.test(src)) return 0;
  if (/seed|fallback|static catalog|ecosystem|official .*circular feed|extracare & circular/.test(src)) return 0;
  if (/coupon engine/.test(src)) return 24 * HOUR; // hourly engine; a day is generous
  if (/flipp/.test(src)) return 24 * HOUR; // weekly-ad items should carry valid_to
  if (/slickdeals|hip2save|southern savers|money saving mom|dealnews|krazy coupon|free stuff finder|retailmenot|checkout 51/.test(src))
    return 72 * HOUR; // blog/RSS posts go stale fast
  if (/cheapshark|gamerpower|epic games/.test(src)) return 72 * HOUR;
  if (/google search grounding|ai_synthesized|ai synthesized/.test(src) || d?.verification?.method === 'ai_synthesized_audit')
    return 24 * HOUR;
  if (/official|retailer.*api|merchant feed/.test(src)) return 7 * 24 * HOUR;
  return 48 * HOUR;
}

/** The real observed timestamp for a deal, or null if none is on file. */
export function observedAtMs(d: any): number | null {
  const candidates = [
    d?.verification?.observedAt,
    d?.observedAt,
    d?.verification?.lastChecked,
    d?.verification?.lastSuccessful,
    d?.createdAt,
  ];
  for (const c of candidates) {
    const t = parseDealDate(c);
    if (t !== null) return t;
  }
  return null;
}

export function expirationMs(d: any): number | null {
  return parseDealDate(d?.expiration?.expirationDate, true);
}

/**
 * Dead = pulled from every serving path. A deal is dead when flagged
 * expired, past its real expirationDate, or dateless and older than its
 * source TTL (including dateless with no observed timestamp at all).
 */
export function isDeadDealHonest(d: any, now: number = Date.now()): boolean {
  if (!d || !d.id) return true;
  if (d.expiration?.isExpired === true) return true;
  if (d.verification?.status === 'EXPIRED' || d.verification?.status === 'INVALID') return true;
  if (d.deadLinkStatus && d.deadLinkStatus !== 'ACTIVE') return true;
  const exp = expirationMs(d);
  if (exp !== null) return exp < now;
  // Dateless: lives only within TTL of a real observation.
  const observed = observedAtMs(d);
  if (observed === null) return true;
  if (observed > now + 5 * 60 * 1000) return true; // future-dated = manufactured
  return now - observed > ttlMsForDeal(d);
}

export function isLiveDeal(d: any, now: number = Date.now()): boolean {
  return !isDeadDealHonest(d, now);
}

export function isDeadPromoCodeHonest(c: any, now: number = Date.now()): boolean {
  if (!c || !c.code) return true;
  if (c.verificationStatus === 'EXPIRED') return true;
  const exp = parseDealDate(c.expirationDate, true);
  if (exp !== null) return exp < now;
  // Dateless codes live 72h from a real observation, then die.
  const observed =
    parseDealDate(c.observedAt) ??
    (typeof c.lastVerifiedTimestamp === 'number' && c.lastVerifiedTimestamp > 0
      ? c.lastVerifiedTimestamp
      : null);
  if (observed === null) return true;
  if (observed > now + 5 * 60 * 1000) return true;
  return now - observed > 72 * HOUR;
}

// ---------------------------------------------------------------------------
// Money: checkout today vs delayed value vs net
// ---------------------------------------------------------------------------

export interface DealMoney {
  /** Cash/card paid at checkout today, or null when not in the data. */
  checkoutToday: number | null;
  /** Delayed value (store rewards + receipt rebates + portal), or null. */
  earnBack: number | null;
  /** checkoutToday - earnBack, or null. Negative = moneymaker. */
  net: number | null;
  isTrulyFree: boolean;
  label: string;
}

const money2 = (n: number) => `$${n.toFixed(2)}`;

export function dealMoney(d: any): DealMoney {
  const r = d?.savingsRecipe;
  let checkout: number | null = null;
  let earn: number | null = null;
  let net: number | null = null;
  // Explicit pay/earn/net from a matchup/freebie source (Dec 31, 2026):
  // checkoutToday is what leaves your pocket today; earnBack arrives
  // later; net = checkout - earn. Never collapse earn into checkout.
  if (!r && typeof d?.checkoutToday === 'number' && Number.isFinite(d.checkoutToday)
      && typeof d?.earnBack === 'number' && Number.isFinite(d.earnBack) && d.earnBack > 0) {
    checkout = d.checkoutToday;
    earn = d.earnBack;
    net = typeof d.netCost === 'number' && Number.isFinite(d.netCost)
      ? d.netCost
      : Math.round((checkout - earn) * 100) / 100;
    const isTrulyFreeX = checkout === 0;
    return {
      checkoutToday: checkout, earnBack: earn, net, isTrulyFree: isTrulyFreeX,
      label: checkout === 0
        ? `$0 at checkout, earn ${money2(earn)} back (net ${money2(net)})`
        : `Pay ${money2(checkout)}, earn ${money2(earn)} back (net ${money2(net)})`,
    };
  }
  if (r && typeof r.outOfPocketToday === 'number' && Number.isFinite(r.outOfPocketToday)) {
    checkout = r.outOfPocketToday;
    earn =
      typeof r.delayedValue === 'number' && Number.isFinite(r.delayedValue)
        ? r.delayedValue
        : (Number(r.totalRewardsEarned) || 0) + (Number(r.totalCashbackRebates) || 0);
    net =
      typeof r.effectiveNetCost === 'number' && Number.isFinite(r.effectiveNetCost)
        ? r.effectiveNetCost
        : checkout - earn;
  } else if (typeof d?.outOfPocketPrice === 'number' && Number.isFinite(d.outOfPocketPrice)) {
    checkout = d.outOfPocketPrice;
    net = typeof d.estimatedFinalPrice === 'number' ? d.estimatedFinalPrice : checkout;
    earn = Math.max(0, checkout - net);
  } else if (typeof d?.currentPrice === 'number' && Number.isFinite(d.currentPrice)) {
    checkout = d.currentPrice;
    net = typeof d.estimatedFinalPrice === 'number' ? d.estimatedFinalPrice : checkout;
    earn = Math.max(0, checkout - net);
  } else if (typeof d?.estimatedFinalPrice === 'number' && Number.isFinite(d.estimatedFinalPrice)) {
    net = d.estimatedFinalPrice;
  }
  // A $0 placeholder with an explicit NOT_FREE classification is an
  // unknown price, not a free item.
  if (checkout === 0 && d?.freeClassification === 'NOT_FREE' && !r && typeof d?.outOfPocketPrice !== 'number') {
    checkout = null;
    earn = null;
    net = null;
  }
  const isTrulyFree = checkout === 0;
  let label: string;
  if (checkout === null) label = net !== null ? `Net ${money2(net)} (checkout amount not in data)` : 'Price not in data';
  else if (checkout === 0 && (earn ?? 0) > 0) label = `$0 at checkout, earn ${money2(earn!)} back (net ${money2(net ?? -earn!)})`;
  else if (checkout === 0) label = 'FREE — $0 at checkout';
  else if ((earn ?? 0) > 0) label = `Pay ${money2(checkout)}, earn ${money2(earn!)} back (net ${money2(net ?? checkout - earn!)})`;
  else label = `Pay ${money2(checkout)}`;
  return { checkoutToday: checkout, earnBack: earn, net, isTrulyFree, label };
}

// ---------------------------------------------------------------------------
// Affiliate detection / outbound links
// ---------------------------------------------------------------------------

const AFFILIATE_HOSTS =
  /(^|\.)(viglink\.com|sovrn\.com|skimlinks\.com|go\.skimresources\.com|anrdoezrs\.net|dpbolvw\.net|jdoqocy\.com|kqzyfj\.com|tkqlhce\.com|shareasale\.com|awin1\.com|impact\.com|pxf\.io|sjv\.io|rakuten\.com|topcashback\.com|capitaloneshopping\.com|ibotta\.com|referral\.fetch\.com)$/i;
const AFFILIATE_PARAMS = [
  'tag', 'campid', 'customid', 'aff_id', 'affid', 'affiliate', 'affiliate_id',
  'irclickid', 'irgwc', 'awc', 'sscid', 'subid', 'sub_id', 'clickref',
  'ranmid', 'raneaid', 'ransiteid', 'cjevent', 'publisher', 'partner_id',
  'ref', 'referral', 'r', 'u1', 'subId1',
];

export function affiliateNetworkForUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (/viglink|sovrn/.test(host)) return 'Sovrn/VigLink';
  if (/skim/.test(host)) return 'Skimlinks';
  if (AFFILIATE_HOSTS.test(host)) return host.replace(/^www\./, '');
  // Amazon Associates tag, eBay campid, etc. — only count params that are
  // unambiguously affiliate on that merchant.
  if (/amazon\./.test(host) && u.searchParams.has('tag')) return 'Amazon Associates';
  if (/ebay\./.test(host) && (u.searchParams.has('campid') || u.searchParams.has('customid'))) return 'eBay Partner Network';
  if (/walmart\./.test(host) && (u.searchParams.has('affiliate') || u.searchParams.has('u1'))) return 'Walmart Affiliates';
  for (const p of AFFILIATE_PARAMS) {
    if (['tag', 'ref', 'r'].includes(p)) continue; // too generic alone
    if (u.searchParams.has(p)) return 'Affiliate link';
  }
  return null;
}

export const AFFILIATE_DISCLOSURE =
  'Affiliate link: Snagz may earn a commission from qualifying purchases made through this link, at no extra cost to you. Commissions do not affect deal rankings.';
export const VIGLINK_DISCLOSURE =
  'Outbound retailer links on Snagz SEO pages are rewritten by Sovrn/VigLink, which may earn Snagz a commission from qualifying purchases at no extra cost to you. Commissions do not affect deal rankings.';

/**
 * CVS clip link: as close to the actual coupon as the data allows.
 * CVS digital coupons live behind the ExtraCare account — there is no
 * public per-coupon deep link in our data — so the closest honest link is
 * the CVS coupon center / weekly ad with the coupon named, never a
 * generic category page presented as the coupon. When the deal data
 * itself carries a coupon URL, that wins.
 */
export function cvsClipLink(d: any): OutboundLink | null {
  const isCvs = /cvs/i.test(`${d?.storeName || ''} ${d?.storeDomain || ''} ${d?.storeId || ''}`);
  if (!isCvs) return null;
  const coupons: any[] = d?.savingsRecipe?.coupons || [];
  const clipCoupons = coupons.filter((c) => c?.clipRequired);
  const withUrl = clipCoupons.find((c) => typeof c?.clipUrl === 'string' && /^https?:\/\//.test(c.clipUrl))
    || coupons.find((c) => typeof c?.url === 'string' && /^https?:\/\//.test(c.url));
  if (withUrl) {
    const url = withUrl.clipUrl || withUrl.url;
    return { url, kind: 'clip', label: `Clip: ${withUrl.title}`, isAffiliateLink: !!affiliateNetworkForUrl(url), affiliateNetwork: affiliateNetworkForUrl(url) || undefined };
  }
  if (!clipCoupons.length) return null;
  const names = clipCoupons.map((c) => c.title).join('; ');
  return {
    // CVS coupon center is where ExtraCare digitals are actually clipped;
    // the label names the exact coupon(s) to clip there.
    url: 'https://www.cvs.com/extracare/coupons',
    kind: 'clip',
    label: `Clip in CVS ExtraCare coupon center: ${names}`,
    isAffiliateLink: false,
  };
}

/**
 * Ordered outbound links for a deal: affiliate (monetized) equivalents
 * first, then clip, merchant, source. URLs are passed through untouched —
 * affiliate tags/sub-IDs are never stripped.
 */
const SOURCE_SITE_RE = /(^|\.)(hip2save|southernsavers|moneysavingmom|freestufffinder|thekrazycouponlady|krazycouponlady|dealnews|slickdeals|dontpayfull|couponfollow|retailmenot|gamerpower|cheapshark)\.(com|net)$/i;
export function isSourceSiteLink(url: unknown): boolean {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false;
  try { return SOURCE_SITE_RE.test(new URL(url).hostname.toLowerCase()); } catch { return false; }
}

export function outboundLinksForDeal(d: any): OutboundLink[] {
  const links: OutboundLink[] = [];
  const seen = new Set<string>();
  const push = (url: unknown, kind: OutboundLink['kind'], label: string) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || seen.has(url)) return;
    // Link rule (Dec 31, 2026): a deal click goes to the actual
    // product/store offer, NEVER back to the editorial source site.
    // Source links are attribution only and are not outbound destinations.
    if (kind !== 'source' && isSourceSiteLink(url)) return;
    if (kind === 'source') return;
    seen.add(url);
    const network = affiliateNetworkForUrl(url);
    links.push({ url, kind: network ? 'affiliate' : kind, label, isAffiliateLink: !!network, affiliateNetwork: network || undefined });
  };
  push(d?.affiliateUrl, 'affiliate', `View at ${d?.storeName || 'store'}`);
  const clip = cvsClipLink(d);
  if (clip && !seen.has(clip.url)) {
    seen.add(clip.url);
    links.push(clip);
  }
  push(d?.targetUrl, 'merchant', `View at ${d?.storeName || 'store'}`);
  push(d?.directMerchantUrl, 'merchant', `View at ${d?.storeName || 'store'}`);
  push(d?.sourceUrl, 'source', 'Source');
  const rank = (l: OutboundLink) => (l.isAffiliateLink ? 0 : l.kind === 'clip' ? 1 : l.kind === 'merchant' ? 2 : 3);
  return links.sort((a, b) => rank(a) - rank(b));
}

// ---------------------------------------------------------------------------
// Promo-code + cashback-portal layers (stackMath semantics, payload surface)
// ---------------------------------------------------------------------------

const PORTAL_PROVIDERS = /rakuten|topcashback|capital one shopping|befrugal|mr\.?\s*rebates|swagbucks|giving assistant|shopathome|activejunky/i;

export interface PromoPortalInfo {
  promoCode: string | null;
  /** Portal layer present in the deal data itself (never invented). */
  portalCashback: { provider: string; amount: number | null; percent: number | null } | null;
  /** True when a promo code and a portal layer coexist. */
  codeVoidsCashbackRisk: boolean;
  warnings: string[];
}

export function promoPortalForDeal(d: any): PromoPortalInfo {
  const warnings: string[] = [];
  const code: string | null =
    (typeof d?.code === 'string' && d.code.trim()) ||
    (d?.savingsRecipe?.coupons || []).find((c: any) => c?.code)?.code ||
    null;
  let portal: PromoPortalInfo['portalCashback'] = null;
  for (const cb of d?.savingsRecipe?.cashbackRebates || []) {
    if (PORTAL_PROVIDERS.test(String(cb?.provider || ''))) {
      portal = {
        provider: String(cb.provider),
        amount: typeof cb.amount === 'number' ? cb.amount : null,
        percent: typeof cb.percent === 'number' ? cb.percent : null,
      };
      break;
    }
  }
  if (!portal) {
    for (const c of d?.stacking?.components || []) {
      if (c?.type === 'cashback' && PORTAL_PROVIDERS.test(String(c?.title || c?.description || ''))) {
        portal = {
          provider: String(c.title || 'Cashback portal'),
          amount: typeof c.discountAmount === 'number' ? c.discountAmount : null,
          percent: typeof c.discountPercentage === 'number' ? c.discountPercentage : null,
        };
        break;
      }
    }
  }
  const risk = !!(code && portal);
  if (risk) {
    warnings.push(
      `Promo code ${code} may void ${portal!.provider} cashback-portal earnings — most portals pay $0 when a code they did not supply is used. Portal value is excluded from the net unless the portal confirms it.`
    );
  } else if (code) {
    warnings.push(
      `Using promo code ${code} can void cashback-portal earnings (Rakuten/TopCashback/etc.) if you shop through a portal — no portal rate is included in this deal's math.`
    );
  }
  return { promoCode: code, portalCashback: portal, codeVoidsCashbackRisk: risk, warnings };
}

// ---------------------------------------------------------------------------
// Title-stated price + restriction extraction
// ---------------------------------------------------------------------------

/**
 * The sale price a title itself states (last explicit $ amount that is not
 * a reg/was/MSRP figure, a "$X off" / "save $X" amount, or a per-unit
 * price). Description amounts are NEVER mined: a $1 mention in the body
 * once turned a $900 gift card into "Pay $1.00".
 */
export function titleStatedPrice(title: unknown): number | null {
  const t = String(title || '');
  // Explicit pay-price phrasing wins over every other amount in the title:
  // "Pay Only $5.62 for $52.92 Worth" pays $5.62, not $52.92.
  const pay = t.match(/\bpay\s+(?:only\s+)?\$\s*([0-9]+(?:\.[0-9]{1,2})?)/i)
    || t.match(/\bonly\s+\$\s*([0-9]+(?:\.[0-9]{1,2})?)\b(?!\s*(?:off|per|each)\b)/i);
  if (pay) return parseFloat(pay[1]);
  // Cents pricing: "Junior Bacon Cheeseburger 1¢ with Purchase" = $0.01.
  const cents = t.match(/\b([0-9]{1,3})\s*(?:¢|cents?\b)/i);
  if (cents) return parseInt(cents[1], 10) / 100;
  const scan = t.replace(/\([^)]*\)/g, ' ');
  const re = /\$\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/g;
  let m: RegExpExecArray | null;
  let found: number | null = null;
  while ((m = re.exec(scan)) !== null) {
    const before = scan.slice(Math.max(0, m.index - 28), m.index).toLowerCase();
    const after = scan.slice(m.index + m[0].length, m.index + m[0].length + 16).toLowerCase();
    if (/\b(reg\.?|regular|regularly|was|msrp|list|retail|originally|normally|save|get|earn|worth|value|up to|compare to|w\/|with|orders? (over|of)|spend)\s*:?\s*$/.test(before)) continue;
    if (/^\s*(off\b|each\b|worth\b|value\b|\/\s*(oz|lb|ct|count|pack|unit)\b|per\b)/.test(after)) continue;
    const v = parseFloat(m[1].replace(/,/g, ''));
    if (Number.isFinite(v) && v > 0) found = v;
  }
  return found;
}

/** Discount stated in a title with no shelf price: "$6 Off", "BOGO 50%". */
export function titleStatedDiscount(title: unknown): string | null {
  const t = String(title || '');
  const bogo = t.match(/\bBOGO\s*([0-9]{1,3})\s*%/i);
  if (bogo) return `BOGO ${bogo[1]}% OFF`;
  if (/\bbuy one,? get one\b/i.test(t)) return 'BOGO';
  const off = t.match(/\$\s*([0-9]+(?:\.[0-9]{1,2})?)\s*off\b/i);
  if (off) return `$${parseFloat(off[1]).toFixed(2)} OFF`;
  const pct = t.match(/\b([0-9]{1,3})\s*%\s*off\b/i);
  if (pct) return `${pct[1]}% OFF`;
  return null;
}

/** Title claims the item itself is FREE (not free shipping / BOGO-free). */
export function titleClaimsFree(title: unknown): boolean {
  const t = String(title || '').trim();
  // Only an explicit free-item claim: "FREE Tide...", "3 FREE Months...",
  // "FREE 6-Month Trial". Not "Aluminum Free", "free & clear",
  // "fluoride-free", "Free Prime Shipping", or brand names.
  return /^free\b/i.test(t) || /\b[0-9]+\s+free\s+(months?|weeks?|days?|trial)\b/i.test(t)
    || /\bfree\s+(trial|months?|item|product)\b/i.test(t);
}

const RESTRICTION_RE =
  /\b(limit\b[^.;]*|excludes?\b[^.;]*|excluding\b[^.;]*|membership required[^.;]*|requires? (a |an )?(membership|subscription|loyalty|account)[^.;]*|subscribe ?& ?save[^.;]*|s&s[^.;]*|clip (the |this )?(coupon|offer)[^.;]*|digital coupon required[^.;]*|in-store only|online only|with (a )?purchase[^.;]*|minimum (purchase|spend)[^.;]*|new customers? only[^.;]*|first order[^.;]*|participating (stores|locations)[^.;]*|select (styles|items|products)[^.;]*|while supplies last|one per (household|customer|transaction)[^.;]*)/gi;

/** Restriction/exclusion lines stated in the deal's own text. */
export function extractRestrictions(d: any): string[] {
  const out: string[] = [];
  const push = (s: string) => {
    const t = s.replace(/\s+/g, ' ').trim().replace(/[.,;]+$/, '');
    if (t.length >= 4 && t.length <= 160 && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
  };
  for (const field of [d?.termsAndConditions, d?.freeRequirementNote]) {
    if (typeof field === 'string' && field.trim()) push(field);
  }
  if (Array.isArray(d?.restrictions)) for (const r of d.restrictions) if (typeof r === 'string') push(r);
  const text = `${d?.title || ''}. ${d?.description || ''}`;
  for (const m of text.matchAll(RESTRICTION_RE)) push(m[0]);
  return out.slice(0, 6);
}

// ---------------------------------------------------------------------------
// Sanitizer
// ---------------------------------------------------------------------------

function fmtDateUtc(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

/**
 * Return an honest copy of a deal for serving. Does not mutate the input.
 * Caller must still drop dead deals (isDeadDealHonest) — sanitizing a dead
 * deal does not resurrect it.
 */
export function sanitizeDeal<T extends Record<string, any>>(input: T, now: number = Date.now()): T {
  if (!input || typeof input !== 'object') return input;
  const d: any = { ...input };
  // --- Pricing guardrail: checkout may not contradict the title price ---
  // Collector min/max $-mining once priced a "$1000 gift card $900" title
  // at $1.00. With no savings recipe explaining a deeper stack, a checkout
  // under half the title-stated price is a parse error, not a deal: the
  // title price wins and discount % is recomputed from real figures.
  const titlePrice = titleStatedPrice(d.title);
  if (!d.savingsRecipe) {
    const fields = ['outOfPocketPrice', 'currentPrice', 'estimatedFinalPrice'] as const;
    const present = fields.filter((f) => typeof d[f] === 'number' && Number.isFinite(d[f]));
    const lowest = typeof d.outOfPocketPrice === 'number' ? d.outOfPocketPrice
      : typeof d.currentPrice === 'number' ? d.currentPrice
      : present.length ? Math.min(...present.map((f) => d[f])) : null;
    delete d.priceCorrectedFromTitle;
    const clearPrices = () => { delete d.currentPrice; delete d.estimatedFinalPrice; delete d.outOfPocketPrice; };
    if (titlePrice !== null && lowest === null) {
      // Title states the price, payload has none: use the stated price.
      d.currentPrice = titlePrice;
      d.estimatedFinalPrice = titlePrice;
      d.priceFromTitle = true;
    } else if (titlePrice !== null && lowest !== null
      && Math.abs(lowest - titlePrice) > Math.max(0.1, titlePrice * 0.25)) {
      // Checkout contradicts the title price in EITHER direction (mined
      // $1 for a $900 card; mined $52.92 "worth" for a $5.62 haul).
      // The title-stated pay price wins; discount % recomputed below.
      d.currentPrice = titlePrice;
      d.estimatedFinalPrice = titlePrice;
      delete d.outOfPocketPrice;
      if (typeof d.originalPrice === 'number' && d.originalPrice <= titlePrice) delete d.originalPrice;
      delete d.estimatedSavingsPercent;
      d.discountDisplay = `$${titlePrice.toFixed(2)}`;
      d.priceCorrectedFromTitle = true;
    } else if (titlePrice === null && lowest !== null && titleStatedDiscount(d.title)
      && Math.abs(lowest - parseFloat(String(titleStatedDiscount(d.title)).replace(/[^0-9.]/g, '') || 'NaN')) < 0.005) {
      // "$6 Off Gift Cards" priced at $6.00: the discount was mined as
      // the price. Shelf price is not in the data — say so.
      clearPrices();
      d.priceUnverified = true;
    } else if (titleClaimsFree(d.title) && lowest !== null && lowest > 0) {
      // "FREE Tide" at Pay $5.97 with no recipe/earn-back explaining it:
      // contradiction. Never silently charge for a FREE title, and
      // never claim verified $0 either — price is unverified.
      const earn = typeof d.earnBack === 'number' ? d.earnBack : 0;
      if (!(earn >= lowest)) { clearPrices(); d.priceUnverified = true; d.titleClaimsFree = true; }
    }
  }
  if (typeof d.originalPrice === 'number' && typeof d.currentPrice === 'number' && d.originalPrice <= d.currentPrice) {
    delete d.originalPrice;
  }
  const observed = observedAtMs(d);
  const exp = expirationMs(d);
  const money = dealMoney(d);
  const promoPortal = promoPortalForDeal(d);
  const links = outboundLinksForDeal(d);
  const affiliateLink = links.find((l) => l.isAffiliateLink);

  // --- Freshness: real observed time only, absolute dates, no relative ---
  const verification: any = { ...(d.verification || {}) };
  const observedIso = observed !== null && observed <= now + 5 * 60 * 1000 ? new Date(observed).toISOString() : '';
  verification.lastChecked = observedIso;
  verification.lastSuccessful = observedIso;
  verification.observedAt = observedIso || undefined;
  delete verification.lastUserConfirmedAgo;
  verification.verificationAgeHours =
    observed !== null ? Math.max(0, Math.round(((now - observed) / HOUR) * 10) / 10) : undefined;
  const fresh = observed !== null && now - observed <= ttlMsForDeal(d);
  verification.isOutdatedVerification = !fresh;
  const src = sourceText(d);
  const seedLike = /seed|fallback|static catalog|ecosystem/.test(src) || verification.method === 'ai_synthesized_audit';
  if (verification.status === 'VERIFIED_ACTIVE' && (!fresh || seedLike)) {
    verification.status = exp !== null && exp >= now ? 'ACTIVE' : 'UNVERIFIED';
  }
  if (!verification.status) verification.status = 'UNVERIFIED';
  verification.notes = observedIso
    ? `Last observed ${fmtDateUtc(observed!)} from ${verification.source || d.sourceName || 'source on file'}.`
    : 'No observation date on file — not verified.';
  // Trust scores need explicit evidence; seed counts are not evidence.
  const evidence = d.evidence || verification.evidence;
  const hasTrustEvidence = !!(evidence && (evidence.userConfirmations || evidence.userFailureReports || evidence.checkoutProbes));
  verification.confidenceScore = hasTrustEvidence && typeof evidence.confidenceScore === 'number' ? evidence.confidenceScore : null;
  verification.userConfirmations = hasTrustEvidence ? Number(evidence.userConfirmations) || 0 : 0;
  verification.userFailureReports = hasTrustEvidence ? Number(evidence.userFailureReports) || 0 : 0;
  d.verification = verification;

  // --- Expiration label: absolute date or honest dateless TTL note ---
  const expiration: any = { ...(d.expiration || {}) };
  expiration.isExpired = exp !== null ? exp < now : isDeadDealHonest(d, now);
  expiration.isExpiringSoon = exp !== null && exp >= now && exp - now <= 3 * 24 * HOUR;
  expiration.daysRemaining = exp !== null ? Math.max(0, Math.ceil((exp - now) / (24 * HOUR))) : undefined;
  expiration.expirationConfidence =
    expiration.expirationSource === 'retailer_terms' && exp !== null && typeof expiration.expirationConfidence === 'number'
      ? expiration.expirationConfidence
      : null;
  expiration.label =
    exp !== null
      ? `Ends ${fmtDateUtc(exp)}`
      : observedIso
        ? `No expiry on file — last observed ${fmtDateUtc(observed!)}; pulled after ${Math.round(ttlMsForDeal(d) / HOUR)}h without re-observation`
        : 'No expiry or observation date on file';
  d.expiration = expiration;

  // --- Scores: discount depth from real prices only; rest needs evidence ---
  const original = typeof d.originalPrice === 'number' ? d.originalPrice : d.savingsRecipe?.regularTotalPrice;
  const checkout = money.checkoutToday;
  let discountDepth: number | null = null;
  if (typeof original === 'number' && original > 0 && checkout !== null) {
    discountDepth = Math.max(0, Math.min(100, Math.round(((original - checkout) / original) * 100)));
  } else if (typeof d.estimatedSavingsPercent === 'number' && Number.isFinite(d.estimatedSavingsPercent)) {
    discountDepth = Math.max(0, Math.min(100, Math.round(d.estimatedSavingsPercent)));
  }
  const historyPoints: any[] = Array.isArray(d.priceAnalysis?.history) ? d.priceAnalysis.history : [];
  const datedHistory = historyPoints.filter((h) => parseDealDate(h?.date) !== null && typeof h?.price === 'number');
  const hasHistoryEvidence = !!(evidence?.priceHistory && datedHistory.length >= 2);
  if (!hasHistoryEvidence) {
    delete d.priceAnalysis;
    delete d.buyNowVsWait;
    delete d.dealAnalysis;
  }
  if (!hasTrustEvidence) delete d.bestDealEvaluation;
  d.scoreFactors = {
    discountDepth,
    reliability: hasTrustEvidence && typeof evidence.reliability === 'number' ? evidence.reliability : null,
    priceHistoryAdvantage: hasHistoryEvidence && typeof evidence.priceHistoryAdvantage === 'number' ? evidence.priceHistoryAdvantage : null,
    stackPotential: d.savingsRecipe || d.stacking?.isStackable ? (discountDepth !== null ? discountDepth : null) : null,
    communityTrust: hasTrustEvidence && typeof evidence.communityTrust === 'number' ? evidence.communityTrust : null,
  };
  d.dealScore = discountDepth;
  d.dealScoreLabel =
    discountDepth === null ? 'Insufficient data'
    : discountDepth >= 75 ? 'Outstanding Deal'
    : discountDepth >= 50 ? 'Excellent Deal'
    : discountDepth >= 35 ? 'Great Deal'
    : discountDepth >= 20 ? 'Good Value'
    : discountDepth >= 10 ? 'Average'
    : 'Low Value';
  d.dataConfidence = verification.confidenceScore;
  d.scoreEvidence = {
    state: hasTrustEvidence || hasHistoryEvidence ? 'EVIDENCE' : 'INSUFFICIENT_DATA',
    discountDepth: discountDepth !== null ? 'EVIDENCE' : 'INSUFFICIENT_DATA',
    reliability: d.scoreFactors.reliability !== null ? 'EVIDENCE' : 'INSUFFICIENT_DATA',
    priceHistory: hasHistoryEvidence ? 'EVIDENCE' : 'INSUFFICIENT_DATA',
    communityTrust: d.scoreFactors.communityTrust !== null ? 'EVIDENCE' : 'INSUFFICIENT_DATA',
  } as Record<string, EvidenceState>;
  d.popularityCount = hasTrustEvidence ? Number(evidence.popularityCount) || 0 : 0;

  // --- FREE honesty ---
  if (d.freeClassification === '$0_FREE' && !money.isTrulyFree) {
    d.freeClassification = 'NOT_FREE';
  }
  if (d.freeClassification === 'NEARLY_FREE' && !(money.checkoutToday !== null && money.checkoutToday > 0 && money.checkoutToday < 1)) {
    d.freeClassification = 'NOT_FREE';
  }
  // FREE_AFTER_REWARDS only when earn-back actually brings net to ~$0.
  if (d.freeClassification === 'FREE_AFTER_REWARDS'
      && !((money.earnBack ?? 0) > 0 && money.net !== null && money.net <= 0.25)) {
    d.freeClassification = money.checkoutToday !== null && money.checkoutToday > 0 && money.checkoutToday < 1
      ? 'NEARLY_FREE' : 'NOT_FREE';
  }
  // Link rule enforcement at serve time (covers snapshot/seed deals whose
  // stored targetUrl is a source article): destination becomes the
  // retailer's product search, or its homepage. Never the source site.
  if (isSourceSiteLink(d.targetUrl) || isSourceSiteLink(d.directMerchantUrl)) {
    const domain = String(d.storeDomain || '').toLowerCase().replace(/^www\./, '');
    const q = encodeURIComponent(String(d.title || '').replace(/[^a-z0-9 ]/gi, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 8).join(' '));
    const searchByDomain: Record<string, string> = {
      'cvs.com': `https://www.cvs.com/search?searchTerm=${q}`,
      'walgreens.com': `https://www.walgreens.com/store/c/search/product-search.jsp?Ntt=${q}`,
      'target.com': `https://www.target.com/s?searchTerm=${q}`,
      'walmart.com': `https://www.walmart.com/search?q=${q}`,
      'dollargeneral.com': `https://www.dollargeneral.com/search.html?query=${q}`,
      'amazon.com': `https://www.amazon.com/s?k=${q}`,
      'kohls.com': `https://www.kohls.com/search.jsp?search=${q}`,
      'macys.com': `https://www.macys.com/shop/featured/${q}`,
    };
    const dest = searchByDomain[domain]
      || (domain && !SOURCE_SITE_RE.test(domain) ? `https://www.${domain}/` : `https://www.google.com/search?q=${encodeURIComponent(`${d.storeName || ''} ${d.title || ''}`.trim())}`);
    d.targetUrl = dest;
    d.directMerchantUrl = dest;
  }
  if (money.checkoutToday !== null && money.checkoutToday > 0 && (money.earnBack ?? 0) > 0) {
    d.freeRequirementNote = `${money.label} — not free at checkout; rewards/rebates arrive later.`;
  } else if (d.freeClassification !== '$0_FREE' && /free/i.test(String(d.freeRequirementNote || '')) && money.checkoutToday !== null && money.checkoutToday > 0) {
    d.freeRequirementNote = money.label;
  }
  if (typeof d.discountDisplay === 'string' && /\bfree\b/i.test(d.discountDisplay) && !/free\s+(shipping|s&h|delivery|returns?)/i.test(d.discountDisplay) && !money.isTrulyFree) {
    d.discountDisplay = money.label;
  }
  d.priceLabel = money.label;
  if (money.checkoutToday === null) {
    const disc = titleStatedDiscount(d.title);
    if (d.titleClaimsFree) d.priceLabel = 'FREE per title — checkout price not verified in data';
    else if (disc) { d.priceLabel = `${disc} — shelf price not in data`; d.discountDisplay = disc; }
  }
  d.checkoutToday = money.checkoutToday;
  d.earnBack = money.earnBack;
  d.netCost = money.net;
  d.isMoneyMaker = money.net !== null && money.net < 0 && money.checkoutToday !== null;
  d.moneyMakerAmount = d.isMoneyMaker ? Math.abs(money.net!) : undefined;

  // --- Affiliate truth ---
  d.outboundLinks = links;
  const clip = links.find((l) => l.kind === 'clip');
  if (clip) d.clipLink = clip;
  if (affiliateLink) {
    d.isAffiliateLink = true;
    d.affiliateNetwork = affiliateLink.affiliateNetwork;
    d.affiliateDisclosureText = AFFILIATE_DISCLOSURE;
    // Affiliate-first: the monetized equivalent is the primary target.
    d.targetUrl = affiliateLink.url;
  } else {
    // Plain merchant link in the API/app. SEO pages rewrite outbound
    // retailer links via Sovrn/VigLink — disclosed there (seo.ts) and
    // here so no surface claims "no affiliate" while monetizing.
    d.isAffiliateLink = false;
    d.affiliateNetwork = undefined;
    d.affiliateDisclosureText = VIGLINK_DISCLOSURE;
  }

  // --- Promo/portal ---
  d.promoPortal = promoPortal;
  d.stackWarnings = [
    ...((d.savingsRecipe?.stackWarnings as string[]) || []),
    ...promoPortal.warnings,
  ];

  d.restrictions = extractRestrictions(d);
  d.observedAt = observedIso || undefined;
  d.ttlHours = Math.round(ttlMsForDeal(d) / HOUR);
  return d as T;
}

export function sanitizeDeals<T extends Record<string, any>>(deals: T[], now: number = Date.now()): T[] {
  return (deals || []).filter((d) => isLiveDeal(d, now)).map((d) => sanitizeDeal(d, now));
}

export function sanitizePromoCode<T extends Record<string, any>>(input: T, now: number = Date.now()): T {
  const c: any = { ...input };
  const observed =
    parseDealDate(c.observedAt) ??
    (typeof c.lastVerifiedTimestamp === 'number' && c.lastVerifiedTimestamp > 0 ? c.lastVerifiedTimestamp : null);
  const exp = parseDealDate(c.expirationDate, true);
  c.observedAt = observed !== null ? new Date(observed).toISOString() : undefined;
  c.lastVerified = observed !== null ? `Observed ${fmtDateUtc(observed)} (not checkout-tested)` : 'Not verified — no observation date on file';
  c.lastVerifiedTimestamp = observed ?? 0;
  // A code is VERIFIED only with checkout-test evidence on file.
  if (c.verificationStatus === 'VERIFIED' && !c.checkoutTestedAt) {
    c.verificationStatus = 'UNVERIFIED';
  }
  c.portalWarning =
    'Using a promo code can void cashback-portal earnings (Rakuten/TopCashback/etc.) if you shop through a portal.';
  c.expirationLabel = exp !== null ? `Ends ${fmtDateUtc(exp)}` : 'No expiry on file — pulled 72h after observation';
  void now;
  return c as T;
}

export function sanitizePromoCodes<T extends Record<string, any>>(codes: T[], now: number = Date.now()): T[] {
  return (codes || []).filter((c) => !isDeadPromoCodeHonest(c, now)).map((c) => sanitizePromoCode(c, now));
}

export function sanitizeStore<T extends Record<string, any>>(
  input: T,
  liveDealCount: number,
  liveCouponCount?: number
): T {
  const s: any = { ...input };
  s.dealCount = liveDealCount;
  if (typeof liveCouponCount === 'number') s.couponCount = liveCouponCount;
  // Static catalog counts are not live counts.
  s.weeklyAdCount = undefined;
  s.digitalCouponsCount = typeof liveCouponCount === 'number' ? liveCouponCount : undefined;
  s.rewardsCount = undefined;
  s.inStoreLocationsCount = undefined;
  s.popularDiscountText = liveDealCount > 0 ? `${liveDealCount} live deal${liveDealCount === 1 ? '' : 's'} on Snagz` : 'No live deals on Snagz right now';
  // No evidence-backed store trust score exists in the data.
  s.verifiedScore = null;
  s.verifiedScoreEvidence = 'INSUFFICIENT_DATA';
  // Portal/cashback rates are never invented: keep only rates carrying a
  // named provider in the data, and label them as provider-listed.
  if (!s.cashbackProvider) {
    delete s.cashbackRate;
  } else if (typeof s.cashbackRate === 'number') {
    s.cashbackRateNote = `Rate listed by ${s.cashbackProvider} in store data; check the portal before shopping — rates change and promo codes can void portal cashback.`;
  }
  return s as T;
}
