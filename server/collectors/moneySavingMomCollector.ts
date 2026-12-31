import { parseRssFeed, observedAtFromRssItem } from './xmlParser';
import { CollectorResult } from './types';
import {
  COLLECTOR_USER_AGENT,
  classifyFreeOffer,
  extractCentsPrice,
  extractExpiryDate,
  extractFirstPrice,
  extractRegPrice,
  fetchWithTimeout,
  guessStore,
  resolveProductUrl,
  stripHtml
} from './matchupParser';

// Money Saving Mom RSS — weekly "CVS deals under $1" lists and general
// deal roundups. Public WordPress RSS, free, no signup, no API key.
// Verified live Dec 3, 2026: 75 items, fresh. Items carry full
// content:encoded, so the whole post text is in the feed — no
// per-article fetch needed. Easiest matchup feed to parse.
const FEED_URL = 'https://moneysavingmom.com/feed/';
const MAX_ITEMS_SCANNED = 40;
const MAX_DEALS = 20;
const FETCH_TIMEOUT_MS = 8000;

export async function fetchMoneySavingMomDeals(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: 'Money Saving Mom RSS',
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString()
  };

  try {
    const res = await fetchWithTimeout(FEED_URL, FETCH_TIMEOUT_MS, {
      'User-Agent': COLLECTOR_USER_AGENT,
      Accept: 'application/rss+xml, application/xml, text/xml; q=0.9, */*; q=0.8'
    });
    if (!res.ok) throw new Error(`Money Saving Mom RSS responded with HTTP ${res.status}`);
    const items = parseRssFeed(await res.text());

    for (const item of items.slice(0, MAX_ITEMS_SCANNED)) {
      if (result.deals.length >= MAX_DEALS) break;
      // Full post text is in the feed (content:encoded); fall back to
      // the excerpt when a post has none.
      const fullText = stripHtml(item.contentEncoded || item.description || '');
      const titleText = stripHtml(item.title);
      const verdict = classifyFreeOffer(titleText, fullText);
      const currentPrice = verdict?.checkoutToday
        ?? extractFirstPrice(titleText)
        ?? extractCentsPrice(titleText)
        ?? extractFirstPrice(fullText)
        ?? 0;
      if (!verdict && currentPrice <= 0) continue;
      const text = `${titleText} ${fullText}`;
      const store = guessStore(text);
      // Expiry only from a date the source itself prints — never invented.
      const expirationDate = extractExpiryDate(fullText) || extractExpiryDate(titleText);
      const originalPrice = extractRegPrice(text, currentPrice);

      result.deals.push({
        title: titleText,
        description: fullText.substring(0, 300) || titleText,
        storeName: store?.name || 'Online Retailer',
        storeId: store?.id || 'store-general',
        storeDomain: store?.domain || '',
        storeLogo: store?.logo || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=120&h=120&q=80',
        currentPrice,
        originalPrice,
        discountDisplay: verdict
          ? verdict.note
          : originalPrice && originalPrice > currentPrice
            ? `${Math.round(((originalPrice - currentPrice) / originalPrice) * 100)}% OFF ($${currentPrice.toFixed(2)})`
            : `$${currentPrice.toFixed(2)}`,
        dealType: verdict ? 'free_offer' : 'sale',
        category: verdict ? 'Freebies' : 'Weekly Ad Matchups',
        targetUrl: resolveProductUrl({ contentHtml: item.contentEncoded || item.description, storeDomain: store?.domain, storeName: store?.name, title: titleText }),
        productImage: item.thumbnailUrl || store?.logo,
        freeClassification: verdict?.classification || (currentPrice === 0 ? '$0_FREE' : 'NOT_FREE'),
        checkoutToday: verdict?.checkoutToday,
        earnBack: verdict?.earnBack,
        earnProvider: verdict?.earnProvider,
        netCost: verdict?.netCost,
        freeRequirementNote: verdict?.note,
        source: 'Money Saving Mom RSS',
        sourceUrl: item.link,
        dateCollected: observedAtFromRssItem(item), // RSS pubDate; '' = unknown, TTL-expires
          observedAt: observedAtFromRssItem(item),
        expirationDate,
        isExpired: false,
        verificationStatus: 'COMMUNITY_REPORTED', // RSS/blog report, not checkout-verified
        tags: [store?.name || 'Online Deal', 'Money Saving Mom', 'Weekly Ad Matchup']
      });
    }
  } catch (err: any) {
    console.warn('[MoneySavingMomCollector] Failed to fetch deals:', err.message);
    result.error = err.message;
  }

  return result;
}
