import { parseRssFeed, observedAtFromRssItem } from './xmlParser';
import { CollectorResult, RawDiscoveredDeal } from './types';
import {
  COLLECTOR_USER_AGENT,
  classifyFreeOffer,
  extractCentsPrice,
  extractExpiryDate,
  extractFirstPrice,
  fetchWithTimeout,
  resolveProductUrl,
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
  { slug: 'dollar-general', storeId: 'store-dollargeneral', storeName: 'Dollar General', domain: 'dollargeneral.com', logo: 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=120&h=120&q=80' },
  // Verified live Dec 31, 2026: walmart/family-dollar/kroger feeds return
  // 25 fresh items each. (hy-vee/aldi/menards slugs 404; dollar-tree empty.)
  { slug: 'walmart', storeId: 'store-walmart', storeName: 'Walmart', domain: 'walmart.com', logo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80' },
  { slug: 'family-dollar', storeId: 'store-familydollar', storeName: 'Family Dollar', domain: 'familydollar.com', logo: '' },
  { slug: 'kroger', storeId: 'store-kroger', storeName: 'Kroger', domain: 'kroger.com', logo: '' }
];

const MAX_ARTICLES_PER_FEED = 10;
const FETCH_TIMEOUT_MS = 8000;

async function fetchArticle(url: string): Promise<{ text: string; html: string } | null> {
  try {
    const res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS, {
      'User-Agent': COLLECTOR_USER_AGENT,
      Accept: 'text/html,application/xhtml+xml'
    });
    if (!res.ok) return null;
    const html = await res.text();
    // Article body only: drop header/footer/nav noise before stripping.
    const bodyMatch = html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i);
    const bodyHtml = bodyMatch ? bodyMatch[0] : html;
    const text = stripHtml(bodyHtml);
    return text.length > 80 ? { text, html: bodyHtml } : null;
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

      // Priced items AND free/cents/free-after-rewards items are deals.
      // (Skipping no-$ posts dropped every freebie — Dec 31, 2026 fix.)
      const priced = items
        .filter((i) => extractFirstPrice(i.title) !== undefined || extractCentsPrice(i.title) !== undefined || classifyFreeOffer(i.title, stripHtml(i.description || '')) !== null)
        .slice(0, MAX_ARTICLES_PER_FEED);
      const articles = await Promise.all(priced.map((i) => (i.link ? fetchArticle(i.link) : Promise.resolve(null))));

      priced.forEach((item, idx) => {
        const excerpt = stripHtml(item.description || '');
        const article = articles[idx];
        const articleText = article?.text;
        const fullText = articleText || excerpt;
        const verdict = classifyFreeOffer(item.title, fullText);
        const currentPrice = verdict?.checkoutToday ?? extractFirstPrice(item.title) ?? extractCentsPrice(item.title) ?? 0;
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
          discountDisplay: verdict ? verdict.note : `$${currentPrice.toFixed(2)} at ${feed.storeName}`,
          dealType: verdict ? 'free_offer' : 'sale',
          category: verdict ? 'Freebies' : 'Weekly Ad Matchups',
          // Link rule: actual product/store offer, never the source post.
          targetUrl: resolveProductUrl({ articleHtml: article?.html, storeDomain: feed.domain, storeName: feed.storeName, title: item.title }),
          productImage: item.thumbnailUrl || feed.logo,
          freeClassification: verdict?.classification || (currentPrice === 0 ? '$0_FREE' : 'NOT_FREE'),
          checkoutToday: verdict?.checkoutToday,
          earnBack: verdict?.earnBack,
          earnProvider: verdict?.earnProvider,
          netCost: verdict?.netCost,
          freeRequirementNote: verdict?.note,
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
