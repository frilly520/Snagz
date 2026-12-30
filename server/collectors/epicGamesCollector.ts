import { CollectorResult } from './types';
import { fetchWithTimeout } from './matchupParser';

// Epic Games free-games API — current + upcoming free games WITH exact
// start/end dates, which GamerPower (already wired) lacks (it publishes
// end_date "N/A" for the same titles). Public JSON, free, no signup, no
// API key. Verified live Dec 3, 2026: Strange Antiquities free
// Dec 3-10, 2026; a Mystery Game free Dec 10-17, 2026 (upcoming only).
const API_URL =
  'https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US';
const FETCH_TIMEOUT_MS = 8000;

interface EpicElement {
  title?: string;
  price?: { totalPrice?: { discountPrice?: number; originalPrice?: number } };
  promotions?: {
    promotionalOffers?: { promotionalOffers?: { startDate?: string; endDate?: string; discountSetting?: { discountPercentage?: number } }[] }[];
    upcomingPromotionalOffers?: { promotionalOffers?: { startDate?: string; endDate?: string }[] }[];
  };
  catalogNs?: { mappings?: { pageSlug?: string }[] };
  offerMappings?: { pageSlug?: string }[];
  keyImages?: { type?: string; url?: string }[];
}

export async function fetchEpicGamesFreebies(): Promise<CollectorResult> {
  const result: CollectorResult = {
    collectorName: 'Epic Games Free Games API',
    deals: [],
    coupons: [],
    fetchedAt: new Date().toISOString()
  };

  try {
    const res = await fetchWithTimeout(API_URL, FETCH_TIMEOUT_MS, { Accept: 'application/json' });
    if (!res.ok) throw new Error(`Epic Games API responded with HTTP ${res.status}`);
    const data = await res.json();
    const elements: EpicElement[] = data?.data?.Catalog?.searchStore?.elements;
    if (!Array.isArray(elements)) return result;

    const now = Date.now();
    for (const el of elements) {
      const offers = el.promotions?.promotionalOffers?.[0]?.promotionalOffers || [];
      const current = offers[0];
      if (!current?.startDate || !current?.endDate) continue;
      const startMs = new Date(current.startDate).getTime();
      const endMs = new Date(current.endDate).getTime();
      // Only games free RIGHT NOW (upcoming freebies are not deals yet).
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > now || endMs <= now) continue;
      // Only actually-free games (discountPrice 0 / 100% off), not
      // merely discounted titles in the same feed.
      const discountPrice = el.price?.totalPrice?.discountPrice;
      const originalCents = el.price?.totalPrice?.originalPrice;
      if (discountPrice !== 0) continue;
      const title = (el.title || '').trim();
      if (!title) continue;

      const originalPrice =
        typeof originalCents === 'number' && originalCents > 0 ? Math.round(originalCents) / 100 : undefined;
      const pageSlug = el.catalogNs?.mappings?.[0]?.pageSlug || el.offerMappings?.[0]?.pageSlug;
      const targetUrl = pageSlug
        ? `https://store.epicgames.com/en-US/p/${encodeURIComponent(pageSlug)}`
        : 'https://store.epicgames.com/en-US/free-games';
      const thumb = el.keyImages?.find((i) => i.type === 'Thumbnail')?.url
        || el.keyImages?.find((i) => i.type === 'OfferImageWide')?.url;
      const endDate = new Date(current.endDate).toISOString();

      result.deals.push({
        // Same title format as the GamerPower collector, so the two
        // sources dedup to one card (Epic supplies the exact end date).
        title: `[100% $0 FREE] ${title}`,
        description: `${title} is free on the Epic Games Store through ${new Date(endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}.${originalPrice ? ` Regular price $${originalPrice.toFixed(2)}.` : ''} Claim it in the Epic Games Store app or on the web — it stays in your library forever.`,
        storeName: 'Epic Games Store',
        storeId: 'store-epicgames',
        storeDomain: 'epicgames.com',
        storeLogo: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=120&h=120&q=80',
        currentPrice: 0,
        originalPrice,
        discountDisplay: '100% $0 FREE',
        dealType: 'free_offer',
        category: 'Digital & Entertainment',
        targetUrl,
        productImage: thumb,
        freeClassification: '$0_FREE',
        source: 'Epic Games Free Games API',
        sourceUrl: targetUrl,
        dateCollected: new Date().toISOString(), // API fetch = real observation
        observedAt: new Date().toISOString(),
        expirationDate: endDate,
        isExpired: false,
        verificationStatus: 'SOURCE_VERIFIED',
        tags: ['Epic Games Store', 'Freebie', '100% Free', '$0 Deal', 'Verified Giveaway']
      });
    }
  } catch (err: any) {
    console.warn('[EpicGamesCollector] Failed to fetch free games:', err.message);
    result.error = err.message;
  }

  return result;
}
