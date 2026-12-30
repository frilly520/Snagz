import { parseRssFeed, observedAtFromRssItem } from './xmlParser';
import { CollectorResult, RawDiscoveredDeal } from './types';
import {
  COLLECTOR_USER_AGENT,
  extractExpiryDate,
  extractFirstPrice,
  fetchWithTimeout,
  stripHtml
} from './matchupParser';

// Southern Savers per-store RSS feeds — the verified-stack source.
// Public WordPress RSS, free, no signup, no API key. Items are
// excerpt-only, so each linked article is fetched for the full deal math.
// Verified live Dec 3, 2026: 25 items per store feed, fresh Dec 2-3.
const STORE_FEEDS: { slug: string; storeId: string; storeName: string; domain: string; logo: string }[] = [
  { slug: 'cvs', storeId: 'store-cvs', storeName: 'CVS Pharmacy', domain: 'cvs.com', logo: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=120&h=120&q=80' },
  { slug: 'walgreens', storeId: 'store-walgreens', storeName: 'Walgreens', domain: 'walgreens.com', logo: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=120&h=120&q=80' },
  { slug: 'target', storeId: 'store-target', storeName: 'Target', domain: 'target.com', logo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80' },
  { slug: 'dollar-general', storeId: 'store-dollargeneral', storeName: 'Dollar General', domain: 'dollargeneral.com', logo: 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=120&h=120&q=80' }
];

const MAX_ARTICLES_PER_FEED = 6;
const FETCH_TIMEOUT_MS = 8000;

async function fetchArticleText(url: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS, {
      'User-Agent': COLLECTOR_USER_AGENT,
      Accept: 'text/html,application/xhtml+xml'
    });
    if (!res.ok) return null;
    const html = await res.text();
    // Article body only: drop header/footer/nav noise before stripping.
    const bodyMatch = html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i);
    const text = stripHtml(bodyMatch ? bodyMatch[0] : html);
    return text.length > 80 ? text : null;
  } catch {
    return null;
  }
}

export async function fetchSouthernSaversDeals(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: 'Southern Savers Per-Store RSS',
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString()
  };

  for (const feed of STORE_FEEDS) {
    try {
      const res = await fetchWithTimeout(
        `https://www.southernsavers.com/${feed.slug}/feed/`,
        FETCH_TIMEOUT_MS,
        { 'User-Agent': COLLECTOR_USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml; q=0.9, */*; q=0.8' }
      );
      if (!res.ok) {
        console.warn(`[SouthernSaversCollector] HTTP ${res.status} from ${feed.slug} feed`);
        continue;
      }
      const items = parseRssFeed(await res.text());

      // Only items with a price in the title are real deals; cap the
      // (heavier) article fetches per feed.
      const priced = items.filter((i) => extractFirstPrice(i.title) !== undefined).slice(0, MAX_ARTICLES_PER_FEED);
      const articleTexts = await Promise.all(priced.map((i) => (i.link ? fetchArticleText(i.link) : Promise.resolve(null))));

      priced.forEach((item, idx) => {
        const currentPrice = extractFirstPrice(item.title);
        if (currentPrice === undefined) return;
        const excerpt = stripHtml(item.description || '');
        const articleText = articleTexts[idx];
        const fullText = articleText || excerpt;
        // Expiry only from a date the source itself prints — never invented.
        const expirationDate = extractExpiryDate(fullText) || extractExpiryDate(excerpt);
        const description = (articleText || excerpt).substring(0, 600);

        const deal: RawDiscoveredDeal = {
          title: item.title,
          description: description || item.title,
          storeName: feed.storeName,
          storeId: feed.storeId,
          storeDomain: feed.domain,
          storeLogo: feed.logo,
          currentPrice,
          discountDisplay: `$${currentPrice.toFixed(2)} at ${feed.storeName}`,
          dealType: 'sale',
          category: 'Weekly Ad Matchups',
          targetUrl: item.link,
          productImage: item.thumbnailUrl || feed.logo,
          freeClassification: currentPrice === 0 ? '$0_FREE' : 'NOT_FREE',
          source: 'Southern Savers Per-Store RSS',
          sourceUrl: item.link,
          dateCollected: observedAtFromRssItem(item), // RSS pubDate; '' = unknown, TTL-expires
          observedAt: observedAtFromRssItem(item),
          expirationDate,
          isExpired: false,
          verificationStatus: 'COMMUNITY_REPORTED', // RSS/blog report, not checkout-verified
          tags: [feed.storeName, 'Southern Savers', 'Weekly Ad Matchup']
        };
        result.deals.push(deal);
      });
    } catch (err: any) {
      console.warn(`[SouthernSaversCollector] Error fetching ${feed.slug} feed:`, err.message);
      result.error = err.message;
    }
  }

  return result;
}
