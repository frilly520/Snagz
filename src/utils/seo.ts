import { Deal, PromoCode } from '../types';

export interface PageMetaInput {
  title: string;
  description: string;
  url?: string;
  image?: string;
  type?: string;
}

const DEFAULT_SITE_URL = 'https://snagz.vercel.app';
const DEFAULT_OG_IMAGE = `${DEFAULT_SITE_URL}/social/snagz-og-1200x630.png`;

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let tag = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Dynamically updates document title, meta description, canonical URL,
 * Open Graph, and Twitter Card tags for SPA views & shared deals.
 */
export function updatePageMeta({ title, description, url, image, type = 'website' }: PageMetaInput) {
  if (typeof document === 'undefined') return;

  const resolvedUrl =
    url ||
    (typeof window !== 'undefined' ? window.location.href : DEFAULT_SITE_URL);
  const resolvedImage = image || DEFAULT_OG_IMAGE;

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertCanonical(resolvedUrl);

  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', resolvedUrl);
  upsertMeta('property', 'og:image', resolvedImage);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', resolvedImage);
}

/**
 * Resolves a safe external retailer URL for a deal, falling back to store domain.
 */
export function getDealMerchantUrl(deal: Deal): string {
  const candidates = [
    deal.directMerchantUrl,
    deal.targetUrl,
    (deal as any).directUrl,
    (deal as any).affiliateUrl,
    deal.storeDomain ? `https://${deal.storeDomain}` : ''
  ];
  for (const raw of candidates) {
    if (typeof raw === 'string' && /^https?:\/\//i.test(raw.trim())) {
      return raw.trim();
    }
  }
  return 'https://snagz.vercel.app/';
}

/**
 * Builds a clean, share-ready summary for SMS, Reddit, and social media.
 */
export function buildDealShareUrl(dealId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_SITE_URL;
  return `${origin}/?dealId=${encodeURIComponent(dealId)}`;
}

export function formatDealShareText(deal: Deal, currencySymbol = '$'): string {
  const netPrice =
    deal.savingsRecipe?.effectiveNetCost ??
    deal.estimatedFinalPrice ??
    deal.currentPrice;
  const liveExpiry = hasLiveExpiry(deal);
  const priceLine =
    typeof netPrice === 'number' && Number.isFinite(netPrice)
      ? netPrice < 0 && liveExpiry
        ? `FREE + ${currencySymbol}${Math.abs(netPrice).toFixed(2)} Moneymaker`
        : netPrice === 0 && liveExpiry
          ? `${currencySymbol}0.00 FREE`
          : `${currencySymbol}${netPrice.toFixed(2)}`
      : deal.discountDisplay || 'Verified Deal';

  const parts = [
    `${deal.storeName}: ${getDisplayTitle(deal)}`,
    `Price: ${priceLine}${deal.originalPrice && typeof netPrice === 'number' && deal.originalPrice > netPrice ? ` (Reg. ${currencySymbol}${deal.originalPrice.toFixed(2)})` : ''}`,
    deal.code ? `Code: ${deal.code}` : null,
    buildDealShareUrl(deal.id)
  ].filter(Boolean);

  return parts.join('\n');
}

export function formatPromoShareText(promo: PromoCode): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_SITE_URL;
  const parts = [
    `${promo.storeName} Promo Code: ${promo.discount}`,
    `Code: ${promo.code}`,
    promo.description,
    `${origin}/?tab=promocodes&q=${encodeURIComponent(promo.code)}`
  ].filter(Boolean);
  return parts.join('\n');
}

/**
 * Safe clipboard copy with textarea fallback for environments where
 * navigator.clipboard is unavailable or permission-restricted.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy execCommand fallback
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Checks whether a deal or promo code is expired based on real expirationDate
 * or explicit status flags.
 */
export function isDealExpiredNow(deal: Deal): boolean {
  if (deal.expiration?.isExpired || deal.verification?.status === 'EXPIRED') {
    return true;
  }
  if (deal.expiration?.expirationDate) {
    const expMs = new Date(deal.expiration.expirationDate).getTime();
    if (!Number.isNaN(expMs) && expMs < Date.now()) {
      return true;
    }
  }
  return false;
}

/**
 * A moneymaker / FREE claim is only trustworthy when the deal carries a real
 * expiry date still in the future — OR when the deal honestly has no expiry
 * date by design (see isExpiryExempt). Dateless seed deals (e.g. the old
 * Crest / CoverGirl moneymaker claims) must never be badged as free or
 * moneymakers — there is no dated offer behind the claim, so the badge is
 * a lie. Display-only rule: the deal data itself is untouched.
 */
export function hasLiveExpiry(deal: Deal): boolean {
  if (isExpiryExempt(deal)) return true;
  const raw = deal.expiration?.expirationDate;
  if (!raw) return false;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) && ms > Date.now();
}

/**
 * Deals that honestly have no expiry date by design — they must not render
 * "Not verified". Free-game giveaways (GamerPower / Epic publish no end
 * date; they end when keys run out) and rollback / everyday-price items
 * with no published end date (explicitly tagged RollbackNoExpiry in the
 * data, e.g. the Airwick Walmart $7.48 rollback). The exemption is explicit
 * in the data — a $0 free_offer, or the RollbackNoExpiry tag — never
 * inferred from a missing date alone, so dateless coupon stacks (e.g. the
 * undetermined Amazon promo-code seeds) still show "Not verified".
 */
export function isExpiryExempt(deal: Deal): boolean {
  if (deal.dealType === 'free_offer' && deal.freeClassification === '$0_FREE') return true;
  return (deal.tags || []).includes('RollbackNoExpiry');
}

export function getDealNetPrice(deal: Deal): number | undefined {
  const net =
    deal.savingsRecipe?.effectiveNetCost ??
    deal.estimatedFinalPrice ??
    deal.currentPrice;
  return typeof net === 'number' && Number.isFinite(net) ? net : undefined;
}

// A $0.00 / negative net is only a real price when the deal carries a real
// future expiry. Dateless seed deals must never render their net as a
// verified final price — display-only rule, seed data untouched.
export function getDisplayNetPrice(deal: Deal): number | undefined {
  const net = getDealNetPrice(deal);
  if (net === undefined) return undefined;
  if (!hasLiveExpiry(deal) && net <= 0) return undefined;
  return net;
}

// True when the deal's net may be shown as a verified price / savings
// figure. A dateless deal with a positive net is still showable; only the
// $0-or-negative claim needs a dated offer behind it.
export function isNetVerified(deal: Deal): boolean {
  const net = getDealNetPrice(deal);
  return net === undefined || hasLiveExpiry(deal) || net > 0;
}

export function isVerifiedMoneyMaker(deal: Deal): boolean {
  if (!deal.isMoneyMaker || !hasLiveExpiry(deal)) return false;
  const net = getDealNetPrice(deal);
  return Boolean(deal.moneyMakerAmount) || (net !== undefined && net < 0);
}

export function isVerifiedFree(deal: Deal): boolean {
  if (!hasLiveExpiry(deal)) return false;
  // "Free" means a net of exactly $0.00 — nothing else. A $0.01 deal is
  // NOT free (e.g. a Slickdeals "Free S&H" sale mis-tagged $0_FREE), and a
  // negative net is a moneymaker, not a freebie. The old `net <= 0` rule
  // let $0.01 deals into the Freebies section and onto the "100% FREE"
  // badge. freeClassification alone never proves free either.
  const net = getDealNetPrice(deal);
  return net !== undefined && net === 0;
}

/**
 * Display-only scrub for unverified moneymaker / FREE claims in deal text.
 * The old seed deals (e.g. the Crest Walgreens and CoverGirl Target
 * "moneymaker" cards) carry claims like "= 100% FREE!" and
 * "= $0.01 MONEYMAKER!" in their descriptions and "Final cost: Completely
 * FREE ..." steps, with no dated offer behind them. The seed data itself is
 * untouched — the claim is stripped or reworded only when the text is
 * rendered, and only for deals with no verified future expiry. Live dated
 * deals render their text verbatim.
 */

// Trailing "= ... FREE" / "= $0.01 MONEYMAKER" tail on a description.
const UNVERIFIED_CLAIM_TAIL =
  /\s*=\s*(?:\$[\d,]+(?:\.\d{2})?\s*)?(?:100%\s*)?(?:FREE|MONEYMAKER|MONEY MAKER)!?\.?\s*$/i;

// Same claim with no "=" — e.g. "...producing an effective $1.02 MONEY
// MAKER!" or a trailing "$1.02 MONEY MAKER!". A "$" amount or "100%" is
// required before FREE / MONEYMAKER so product names ending in "Free"
// (e.g. "Tide Free") are never touched.
const UNVERIFIED_CLAIM_TAIL_NO_EQUALS =
  /(?:,\s*producing an effective\s+|\s+)(?:\$[\d,]+(?:\.\d{2})?\s*(?:100%\s*)?|100%\s*)(?:FREE|MONEYMAKER|MONEY MAKER)!?\.?\s*$/i;

// A "$X MONEY MAKER" / "100% FREE" claim embedded in a title (e.g.
// "CoverGirl Eye Cosmetics (2-Pack): $1.02 MONEY MAKER (Pay $6.98, ...)").
// Titles are the one place the description scrub does not reach, so the
// claim kept rendering on cards, detail dialogs, tab titles and share text.
const UNVERIFIED_TITLE_CLAIM =
  /\s*:?\s*(?:\$[\d,]+(?:\.\d{2})?\s*(?:100%\s*)?|100%\s*)(?:FREE|MONEYMAKER|MONEY MAKER)\b\.?/i;

export function scrubUnverifiedClaimText(text: string): string {
  return text.replace(UNVERIFIED_CLAIM_TAIL, '').replace(UNVERIFIED_CLAIM_TAIL_NO_EQUALS, '').trim();
}

// A step asserting the final cost is free / a moneymaker.
const UNVERIFIED_FINAL_COST_CLAIM =
  /final cost:.*\b(completely free|100%\s*free|money ?maker)\b/i;

export function getDisplayTitle(deal: Deal): string {
  const raw = deal.title || '';
  if (hasLiveExpiry(deal)) return raw;
  const stripped = raw
    .replace(UNVERIFIED_TITLE_CLAIM, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*[-–—:]\s*$/, '')
    .replace(/^\s*[-–—:]\s*/, '')
    .trim();
  return stripped || raw;
}

export function getDisplayDescription(deal: Deal): string {
  const raw = deal.description || '';
  if (hasLiveExpiry(deal)) return raw;
  return scrubUnverifiedClaimText(raw);
}

export function getDisplayStep(deal: Deal, step: string): string {
  if (hasLiveExpiry(deal)) return step;
  if (UNVERIFIED_FINAL_COST_CLAIM.test(step)) {
    return 'Final cost: not verified — this offer has no expiry date on file, so confirm it is still live before shopping.';
  }
  return scrubUnverifiedClaimText(step);
}

// A discount callout ("100% FREE ($0.00)", "FREE + $0.01 MONEYMAKER") is
// itself a free/moneymaker claim — never render it for a dateless deal, and
// never render it when the net does not back the claim up. A $0.01 deal
// mis-tagged $0_FREE (e.g. a "Free S&H" sale) carries a "100% $0 FREE"
// discountDisplay — the claim is false at $0.01, so the callout is
// suppressed. A "Free Shipping" callout is about delivery, not the price,
// so it is left alone.
export function getDisplayDiscount(deal: Deal): string | undefined {
  const raw = deal.discountDisplay;
  if (!raw) return undefined;
  if (!hasLiveExpiry(deal)) {
    return /free|money ?maker|100%/i.test(raw) ? undefined : raw;
  }
  const priceFreeClaim = /100%|\$0|money ?maker/i.test(raw);
  const shippingOnly = /free\s+(shipping|s&h|delivery|returns?)\b/i.test(raw);
  if (priceFreeClaim && !shippingOnly && !isVerifiedFree(deal) && !isVerifiedMoneyMaker(deal)) {
    return undefined;
  }
  return raw;
}

export function isPromoExpiredNow(promo: PromoCode): boolean {
  if (promo.verificationStatus === 'EXPIRED') return true;
  if (promo.expirationDate) {
    // Treat YYYY-MM-DD as end of that calendar day UTC
    const iso =
      promo.expirationDate.length <= 10
        ? `${promo.expirationDate}T23:59:59Z`
        : promo.expirationDate;
    const expMs = new Date(iso).getTime();
    if (!Number.isNaN(expMs) && expMs < Date.now()) {
      return true;
    }
  }
  return false;
}

export function formatExpirationShort(expirationDate?: string, fallbackLabel?: string): string | null {
  if (expirationDate) {
    const iso =
      expirationDate.length <= 10
        ? `${expirationDate}T23:59:59Z`
        : expirationDate;
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      const diffMs = dt.getTime() - Date.now();
      if (diffMs < 0) {
        return `Expired ${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
      }
      const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
      if (days <= 1) return 'Ends today';
      if (days <= 3) return `Ends in ${days}d`;
      return `Ends ${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
    }
  }
  return fallbackLabel || null;
}
