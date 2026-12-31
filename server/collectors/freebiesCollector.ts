import { parseRssFeed, observedAtFromRssItem } from './xmlParser';
import { CollectorResult, RawDiscoveredDeal } from './types';
import {
  COLLECTOR_USER_AGENT,
  classifyFreeOffer,
  extractExpiryDate,
  extractFirstPrice,
  extractRegPrice,
  fetchWithTimeout,
  guessStore,
  resolveProductUrl,
  stripHtml,
} from './matchupParser';

/**
 * Freebies collector — real free stuff, the Krazy Coupon Lady benchmark
 * category. Sources verified live Dec 31, 2026 (free, no key/signup):
 * - Hip2Save freebies category RSS (100 items, fresh, excerpt-only)
 * - Money Saving Mom freebies category RSS (75 items, full content)
 * - Southern Savers "free" category RSS (25 items, excerpt-only)
 * - Free Stuff Finder main RSS filtered to free/near-free (100 items;
 *   its category feeds return empty, so the main feed is filtered here)
 * Rejected after live probe Dec 31, 2026: KCL (no RSS, GraphQL only),
 * DontPayFull (403), CouponFollow/Coupons.com (404), RetailMeNot (hangs),
 * SmartSource (timeout), PINCHme/SampleSource (no feed items),
 * Ibotta/Fetch offers (login-walled), Checkout 51 (JS app, no offer data
 * in HTML), The Krazy Couponer / Couponing101 (unreachable).
 *
 * Link rule: targetUrl is the actual product/store offer extracted from
 * the post, or a retailer product search — never the source article.
 * Excerpt-only feeds get a capped article fetch for outbound links.
 */

interface FreebieFeed {
  name: string;
  url: string;
  excerptOnly: boolean;
  /** FSF main feed is general deals: keep only classified free/near-free. */
  filterOnly?: boolean;
}

const FEEDS: FreebieFeed[] = [
  { name: 'Hip2Save Freebies RSS', url: 'https://hip2save.com/category/freebies/feed/', excerptOnly: true },
  { name: 'Money Saving Mom Freebies RSS', url: 'https://moneysavingmom.com/category/freebies/feed/', excerptOnly: false },
  { name: 'Southern Savers Free RSS', url: 'https://www.southernsavers.com/category/free/feed/', excerptOnly: true },
  { name: 'Free Stuff Finder RSS', url: 'https://www.freestufffinder.com/?feed=rss2', excerptOnly: false, filterOnly: true },
];

const MAX_ITEMS_PER_FEED = 40;
const MAX_DEALS_PER_FEED = 25;
const MAX_ARTICLE_FETCHES = 12;
const FETCH_TIMEOUT_MS = 8000;

async function fetchArticleHtml(url: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS, {
      'User-Agent': COLLECTOR_USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
    });
    if (!res.ok) return null;
    const html = await res.text();
    const body = html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i);
    return body ? body[0] : html;
  } catch {
    return null;
  }
}

export async function fetchFreebies(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: 'Freebies (Hip2Save/MSM/Southern Savers/FSF)',
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString(),
  };

  await Promise.all(
    FEEDS.map(async (feed) => {
      try {
        const res = await fetchWithTimeout(feed.url, FETCH_TIMEOUT_MS, {
          'User-Agent': COLLECTOR_USER_AGENT,
          Accept: 'application/rss+xml, application/xml, text/xml; q=0.9, */*; q=0.8',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = parseRssFeed(await res.text()).slice(0, MAX_ITEMS_PER_FEED);

        // Classify first so article fetches are spent only on keepers.
        const keepers = items
          .map((item) => {
            const title = stripHtml(item.title);
            const text = stripHtml(item.contentEncoded || item.description || '');
            const verdict = classifyFreeOffer(title, text);
            return { item, title, text, verdict };
          })
          .filter((k) => k.verdict !== null)
          .slice(0, MAX_DEALS_PER_FEED);

        const articleHtmls = feed.excerptOnly
          ? await Promise.all(
              keepers.map((k, i) =>
                i < MAX_ARTICLE_FETCHES && k.item.link ? fetchArticleHtml(k.item.link) : Promise.resolve(null)
              )
            )
          : keepers.map(() => null);

        keepers.forEach((k, idx) => {
          const verdict = k.verdict!;
          const store = guessStore(`${k.title} ${k.text}`);
          const articleHtml = articleHtmls[idx];
          const articleText = articleHtml ? stripHtml(articleHtml) : '';
          const fullText = articleText || k.text;
          // Re-classify with full article text when we have it (earn-back
          // math often lives in the body, not the excerpt).
          const v2 = articleText ? classifyFreeOffer(k.title, fullText) : null;
          const v = v2 && v2.classification !== 'NOT_FREE' ? v2 : verdict;

          const checkout = v.checkoutToday;
          const currentPrice = checkout !== undefined ? checkout : (extractFirstPrice(k.title) ?? 0);
          const originalPrice = extractRegPrice(`${k.title} ${fullText}`, currentPrice > 0 ? currentPrice : undefined);
          const expirationDate = extractExpiryDate(fullText) || extractExpiryDate(k.title);
          const targetUrl = resolveProductUrl({
            articleHtml: articleHtml || undefined,
            contentHtml: k.item.contentEncoded || k.item.description,
            storeDomain: store?.domain,
            storeName: store?.name,
            title: k.title,
          });

          const deal: RawDiscoveredDeal = {
            title: k.title,
            description: (fullText || k.title).substring(0, 500),
            storeName: store?.name || 'Online Freebie',
            storeId: store?.id || 'store-general',
            storeDomain: store?.domain || '',
            storeLogo: store?.logo || '',
            currentPrice,
            originalPrice,
            discountDisplay:
              v.classification === '$0_FREE'
                ? 'FREE — $0 at checkout'
                : v.classification === 'FREE_AFTER_REWARDS'
                  ? `Free after ${v.earnProvider || 'rewards'} (pay ${checkout !== undefined ? '$' + checkout.toFixed(2) : 'at checkout'}, earn $${(v.earnBack ?? 0).toFixed(2)} back)`
                  : v.note,
            dealType: 'free_offer',
            category: 'Freebies',
            targetUrl,
            productImage: k.item.thumbnailUrl || store?.logo,
            freeClassification: v.classification,
            checkoutToday: checkout,
            earnBack: v.earnBack,
            earnProvider: v.earnProvider,
            netCost: v.netCost,
            freeRequirementNote: v.note,
            source: feed.name,
            sourceUrl: k.item.link,
            dateCollected: observedAtFromRssItem(k.item),
            observedAt: observedAtFromRssItem(k.item),
            expirationDate,
            isExpired: false,
            verificationStatus: 'COMMUNITY_REPORTED',
            tags: [store?.name || 'Freebie', 'Freebies', feed.name],
          };
          result.deals.push(deal);
        });
      } catch (err: any) {
        console.warn(`[FreebiesCollector] ${feed.name} failed:`, err.message);
        result.error = result.error || `${feed.name}: ${err.message}`;
      }
    })
  );

  return result;
}
