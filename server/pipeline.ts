import { db } from './db';
import { Deal, DealType, FreeClassification, StackingBreakdown } from '../src/types';
import { allRetailerAdapters } from './retailerAdapters';
import { isDeadDeal } from './deadDeal';
import { sanitizeDeal, observedAtMs } from '../src/utils/dealHonesty';

export interface IngestionSourceAdapter {
  id: string;
  name: string;
  type: 'retailer_official' | 'brand_feed' | 'syndication' | 'public_web_data';
  priority: 1 | 2 | 3 | 4 | 5;
  fetchDeals: () => Promise<Partial<Deal>[]>;
}

// Combine specialized retailer adapters with syndication crawlers
export const sourceAdapters: IngestionSourceAdapter[] = [
  ...allRetailerAdapters.map(adapter => ({
    id: `src-${adapter.storeId}-official`,
    name: `${adapter.storeName} Official Circular & Rewards Feed`,
    type: 'retailer_official' as const,
    priority: 1 as const,
    fetchDeals: () => adapter.fetchDeals()
  })),
];

/**
 * Deal score = discount depth from prices actually present. Reliability,
 * price-history advantage, and community trust are null
 * (INSUFFICIENT_DATA) unless explicit evidence is attached to the deal —
 * there are no default 85/80/75 scores.
 */
export function calculateDealScore(deal: Partial<Deal>): { score: number | null; label: Deal['dealScoreLabel']; factors: Deal['scoreFactors'] } {
  const evidence: any = (deal as any).evidence;
  let discountDepth: number | null = null;
  const checkout = deal.savingsRecipe?.outOfPocketToday ?? deal.outOfPocketPrice ?? deal.currentPrice;
  if (typeof deal.originalPrice === 'number' && deal.originalPrice > 0 && typeof checkout === 'number') {
    discountDepth = Math.max(0, Math.min(100, Math.round(((deal.originalPrice - checkout) / deal.originalPrice) * 100)));
  } else if (typeof deal.estimatedSavingsPercent === 'number' && Number.isFinite(deal.estimatedSavingsPercent)) {
    discountDepth = Math.max(0, Math.min(100, Math.round(deal.estimatedSavingsPercent)));
  }
  const label: Deal['dealScoreLabel'] =
    discountDepth === null ? 'Insufficient data'
    : discountDepth >= 75 ? 'Outstanding Deal'
    : discountDepth >= 50 ? 'Excellent Deal'
    : discountDepth >= 35 ? 'Great Deal'
    : discountDepth >= 20 ? 'Good Value'
    : discountDepth >= 10 ? 'Average'
    : 'Low Value';
  return {
    score: discountDepth,
    label,
    factors: {
      discountDepth,
      reliability: typeof evidence?.reliability === 'number' ? evidence.reliability : null,
      priceHistoryAdvantage: typeof evidence?.priceHistoryAdvantage === 'number' ? evidence.priceHistoryAdvantage : null,
      stackPotential: deal.savingsRecipe || deal.stacking?.isStackable ? discountDepth : null,
      communityTrust: typeof evidence?.communityTrust === 'number' ? evidence.communityTrust : null
    }
  };
}

/**
 * Data Pipeline Executor
 */
export async function runIngestionPipeline(): Promise<{
  discovered: number;
  normalized: number;
  deduped: number;
  saved: number;
  durationMs: number;
}> {
  const start = Date.now();
  let discoveredCount = 0;
  let dedupedCount = 0;
  let savedCount = 0;

  for (const adapter of sourceAdapters) {
    try {
      const rawDeals = await adapter.fetchDeals();
      discoveredCount += rawDeals.length;

      for (const raw of rawDeals) {
        // Dead on arrival (expired, or dateless past source TTL) is
        // never ingested.
        if (raw.id && isDeadDeal(raw as Deal)) continue;
        const existing = db.deals.find(d =>
          (raw.id && d.id === raw.id) ||
          (d.code && raw.code && d.code.toLowerCase() === raw.code.toLowerCase() && d.storeId === raw.storeId) ||
          (d.title.toLowerCase().trim() === (raw.title || '').toLowerCase().trim())
        );
        if (existing) {
          dedupedCount++;
          // Freshness moves only when the source actually re-observed
          // the deal at a newer time — never a bulk re-stamp to now.
          const rawObserved = observedAtMs(raw);
          const existingObserved = observedAtMs(existing);
          if (rawObserved !== null && (existingObserved === null || rawObserved > existingObserved)) {
            existing.verification.lastChecked = new Date(rawObserved).toISOString();
            existing.verification.lastSuccessful = new Date(rawObserved).toISOString();
          }
          continue;
        }
        if (!raw.title || !raw.storeName || !raw.targetUrl) continue;
        const scoreData = calculateDealScore(raw);
        const observed = observedAtMs(raw);
        const observedIso = observed !== null ? new Date(observed).toISOString() : '';
        const newDeal: Deal = sanitizeDeal({
          ...raw,
          id: raw.id || `deal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          title: raw.title,
          description: raw.description || '',
          storeId: raw.storeId || '',
          storeName: raw.storeName,
          storeLogo: raw.storeLogo || '',
          storeDomain: raw.storeDomain || '',
          dealType: (raw.dealType as DealType) || 'sale',
          discountDisplay: raw.discountDisplay || 'See deal',
          category: raw.category || 'General',
          targetUrl: raw.targetUrl,
          directMerchantUrl: raw.directMerchantUrl || raw.targetUrl,
          freeClassification: raw.freeClassification || 'NOT_FREE',
          dealScore: scoreData.score,
          dealScoreLabel: scoreData.label,
          scoreFactors: scoreData.factors,
          verification: raw.verification || {
            status: 'UNVERIFIED',
            lastChecked: observedIso,
            lastSuccessful: observedIso,
            method: 'community_consensus',
            source: adapter.name,
            confidenceScore: null,
            userConfirmations: 0,
            userFailureReports: 0
          },
          expiration: raw.expiration || {
            expirationSource: 'unknown',
            expirationConfidence: null,
            label: 'No expiry on file',
            isExpiringSoon: false,
            isExpired: false
          },
          sourcePriority: adapter.priority,
          sourceName: raw.sourceName || adapter.name,
          channel: raw.channel || 'ONLINE_AND_IN_STORE',
          geoAvailabilityText: raw.geoAvailabilityText || '',
          dataConfidence: null,
          isAffiliateLink: false,
          createdAt: raw.createdAt || observedIso,
          popularityCount: 0,
          tags: raw.tags || []
        } as Deal);
        if (isDeadDeal(newDeal)) continue;
        db.deals.unshift(newDeal);
        savedCount++;
      }
    } catch (err) {
      console.error(`Pipeline adapter ${adapter.id} failed:`, err);
    }
  }

  const durationMs = Date.now() - start;
  db.pipelineRunHistory.unshift({
    timestamp: new Date().toISOString(),
    itemsIngested: savedCount,
    duplicatesFiltered: dedupedCount,
    durationMs
  });

  return {
    discovered: discoveredCount,
    normalized: discoveredCount,
    deduped: dedupedCount,
    saved: savedCount,
    durationMs
  };
}
