import { Deal } from '../../types';
import { getDisplayNetPrice, getDisplayTitle, hasLiveExpiry } from '../../utils/seo';
import { MONEY_STORAGE_KEYS } from './config';

const SITE_URL = 'https://snagz.vercel.app';

/**
 * Anonymous per-device referral code for share attribution (?ref=).
 * This is attribution only: there is no rewards/payout program behind it,
 * and the share card says so. It just lets Snagz tell that a visit came
 * from somebody's shared link.
 */
export function getOrCreateRefCode(): string {
  try {
    const existing = localStorage.getItem(MONEY_STORAGE_KEYS.refCode);
    if (existing && /^[a-z0-9]{6,16}$/.test(existing)) return existing;
    const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
    let code = '';
    const buf = new Uint8Array(8);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(buf);
      for (const b of buf) code += alphabet[b % alphabet.length];
    } else {
      for (let i = 0; i < 8; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    localStorage.setItem(MONEY_STORAGE_KEYS.refCode, code);
    return code;
  } catch {
    return 'snagz';
  }
}

/** First-touch capture of an incoming ?ref= so attribution survives navigation. */
export function captureIncomingRef(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref && /^[a-zA-Z0-9_-]{3,32}$/.test(ref)) {
      const existing = localStorage.getItem(MONEY_STORAGE_KEYS.referredBy);
      if (!existing) {
        localStorage.setItem(
          MONEY_STORAGE_KEYS.referredBy,
          JSON.stringify({ ref, at: new Date().toISOString() })
        );
      }
      return ref;
    }
  } catch {
    // localStorage / URL unavailable — attribution is best-effort only.
  }
  return null;
}

export function buildAttributedShareUrl(dealId: string, refCode = getOrCreateRefCode()): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : SITE_URL;
  return `${origin}/?dealId=${encodeURIComponent(dealId)}&ref=${encodeURIComponent(refCode)}`;
}

export function buildShareText(deal: Deal, url: string, currencySymbol = '$'): string {
  const net = getDisplayNetPrice(deal);
  const live = hasLiveExpiry(deal);
  const priceLine =
    net !== undefined
      ? net < 0 && live
        ? `FREE + ${currencySymbol}${Math.abs(net).toFixed(2)} back after rewards/rebates`
        : net === 0 && live
          ? `${currencySymbol}0.00 FREE`
          : `${currencySymbol}${net.toFixed(2)}`
      : deal.discountDisplay || 'See offer';
  const parts = [
    `${deal.storeName}: ${getDisplayTitle(deal)}`,
    `Price: ${priceLine}${
      deal.originalPrice && net !== undefined && deal.originalPrice > net
        ? ` (Reg. ${currencySymbol}${deal.originalPrice.toFixed(2)})`
        : ''
    }`,
    deal.code ? `Code: ${deal.code}` : null,
    url,
    'Found on Snagz — prices/availability can change, verify before you buy.',
  ].filter(Boolean);
  return parts.join('\n');
}
