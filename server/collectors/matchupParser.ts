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
