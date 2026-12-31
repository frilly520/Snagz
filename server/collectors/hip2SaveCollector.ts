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

// Hip2Save RSS — second, independent matchup source to cross-check
// Southern Savers. Public WordPress RSS, free, no signup, no API key.
// Verified live Dec 3, 2026: 100 items, fresh. Excerpt-only, so the
// excerpt text (which carries the headline prices and dates) is used;
// no per-article fetch — Southern Savers already fetches full articles.
const FEED_URLS = ['https://hip2save.com/feed/', 'https://hip2save.com/category/printable-digital-coupons/feed/'];
const MAX_ITEMS_SCANNED = 40;
const MAX_DEALS = 20;
const FETCH_TIMEOUT_MS = 8000;

export async function fetchHip2SaveDeals(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: 'Hip2Save RSS',
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString()
  };

  try {
    const feedTexts = await Promise.all(FEED_URLS.map(async (u) => {
      try {
        const r = await fetchWithTimeout(u, FETCH_TIMEOUT_MS, {
          'User-Agent': COLLECTOR_USER_AGENT,
          Accept: 'application/rss+xml, application/xml, text/xml; q=0.9, */*; q=0.8'
        });
        return r.ok ? await r.text() : '';
      } catch { return ''; }
    }));
    const items = feedTexts.flatMap((t) => (t ? parseRssFeed(t) : []));
    if (!items.length) throw new Error('Hip2Save RSS unreachable');

    for (const item of items.slice(0, MAX_ITEMS_SCANNED)) {
      if (result.deals.length >= MAX_DEALS) break;
      const text = `${item.title} ${stripHtml(item.description || '')}`;
      const verdict = classifyFreeOffer(item.title, text);
      const currentPrice = verdict?.checkoutToday
        ?? extractFirstPrice(stripHtml(item.description || ''))
        ?? extractFirstPrice(item.title)
        ?? extractCentsPrice(item.title)
        ?? 0;
      if (!verdict && currentPrice <= 0) continue;
      const store = guessStore(text);
      // Expiry only from a date the source itself prints — never invented.
      const expirationDate = extractExpiryDate(text);
      const originalPrice = extractRegPrice(text, currentPrice);

      result.deals.push({
        title: item.title,
        description: stripHtml(item.description || '').substring(0, 300) || item.title,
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
        targetUrl: resolveProductUrl({ contentHtml: item.contentEncoded || item.description, storeDomain: store?.domain, storeName: store?.name, title: item.title }),
        productImage: item.thumbnailUrl || store?.logo,
        freeClassification: verdict?.classification || (currentPrice === 0 ? '$0_FREE' : 'NOT_FREE'),
        checkoutToday: verdict?.checkoutToday,
        earnBack: verdict?.earnBack,
        earnProvider: verdict?.earnProvider,
        netCost: verdict?.netCost,
        freeRequirementNote: verdict?.note,
        source: 'Hip2Save RSS',
        sourceUrl: item.link,
        dateCollected: observedAtFromRssItem(item), // RSS pubDate; '' = unknown, TTL-expires
          observedAt: observedAtFromRssItem(item),
        expirationDate,
        isExpired: false,
        verificationStatus: 'COMMUNITY_REPORTED', // RSS/blog report, not checkout-verified
        tags: [store?.name || 'Online Deal', 'Hip2Save', 'Weekly Ad Matchup']
      });
    }
  } catch (err: any) {
    console.warn('[Hip2SaveCollector] Failed to fetch deals:', err.message);
    result.error = err.message;
  }

  return result;
}
