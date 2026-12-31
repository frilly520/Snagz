import { parseRssFeed, observedAtFromRssItem } from './xmlParser';
import { CollectorResult } from './types';
import {
  COLLECTOR_USER_AGENT,
  extractFirstPrice,
  extractRegPrice,
  fetchWithTimeout,
  guessStore,
  resolveProductUrl,
  stripHtml
} from './matchupParser';

// DealNews RSS — editor-vetted product deals from ~2,000 online
// retailers, with prices in titles. Public RSS, free, no signup, no
// API key. DealNews' terms require attributing DealNews and not
// modifying links/referral codes — the source name and the article link
// are kept verbatim on every deal. Editors-choice only, to cap volume.
// Verified live Dec 3, 2026: www feed 50 items; the s1.dlnws.com
// editors-choice host is tried first, www is the fallback.
const EDITORS_CHOICE_URL = 'https://s1.dlnws.com/dealnews/rss/editors-choice.xml';
const FALLBACK_URL = 'https://www.dealnews.com/?rss=1';
const MAX_DEALS = 25;
const FETCH_TIMEOUT_MS = 8000;

async function fetchFeed(url: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS, {
      'User-Agent': COLLECTOR_USER_AGENT,
      Accept: 'application/rss+xml, application/xml, text/xml; q=0.9, */*; q=0.8'
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text.includes('<item') ? text : null;
  } catch {
    return null;
  }
}

export async function fetchDealNewsDeals(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: "DealNews Editors' Choice RSS",
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString()
  };

  try {
    const xml = (await fetchFeed(EDITORS_CHOICE_URL)) ?? (await fetchFeed(FALLBACK_URL));
    if (!xml) throw new Error('DealNews RSS unreachable on both hosts');
    const items = parseRssFeed(xml);

    for (const item of items.slice(0, MAX_DEALS)) {
      const title = stripHtml(item.title);
      const descText = stripHtml(item.description || '');
      // Price from the title ("... for $89 + $11 shipping"); skip posts
      // with no price. No expiry is published in the feed — never invent
      // one; a deal with no date renders "Active while inventory lasts".
      const currentPrice = extractFirstPrice(title) ?? extractFirstPrice(descText);
      if (currentPrice === undefined || currentPrice <= 0) continue;
      const originalPrice = extractRegPrice(descText, currentPrice);
      // Store from the snippet ("At Dooney & Bourke, this ... is $89.").
      const storeMatch = descText.match(/^At\s+([A-Z][A-Za-z0-9&'’.\- ]{1,40}?),/);
      const storeName = storeMatch ? storeMatch[1].trim() : 'Online Retailer';
      const storeSlug = storeName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'general';

      result.deals.push({
        title,
        // Attribution required by DealNews' RSS terms.
        description: `via DealNews — ${descText.substring(0, 260)}` || title,
        storeName,
        storeId: `store-${storeSlug}`,
        storeDomain: guessStore(`${title} ${descText}`)?.domain || '',
        storeLogo: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=120&h=120&q=80',
        currentPrice,
        originalPrice,
        discountDisplay:
          originalPrice && originalPrice > currentPrice
            ? `${Math.round(((originalPrice - currentPrice) / originalPrice) * 100)}% OFF ($${currentPrice.toFixed(2)})`
            : `$${currentPrice.toFixed(2)}`,
        dealType: 'sale',
        category: 'Retail & Electronics',
        targetUrl: resolveProductUrl({ contentHtml: item.contentEncoded || item.description, storeDomain: guessStore(`${title} ${descText}`)?.domain, storeName, title }),
        productImage: item.thumbnailUrl,
        freeClassification: currentPrice === 0 ? '$0_FREE' : 'NOT_FREE',
        source: "DealNews Editors' Choice RSS",
        sourceUrl: item.link,
        dateCollected: observedAtFromRssItem(item), // RSS pubDate; '' = unknown, TTL-expires
          observedAt: observedAtFromRssItem(item),
        expirationDate: null,
        isExpired: false,
        verificationStatus: 'COMMUNITY_REPORTED', // RSS/blog report, not checkout-verified
        tags: [storeName, 'DealNews', 'Editors Choice']
      });
    }
  } catch (err: any) {
    console.warn('[DealNewsCollector] Failed to fetch deals:', err.message);
    result.error = err.message;
  }

  return result;
}
