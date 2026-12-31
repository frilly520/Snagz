import { db } from '../db';
import { fetchSlickdealsRss } from './slickdealsCollector';
import { fetchFlippWeeklyAds, FLIPP_LANDING_URLS } from './flippCollector';
import { fetchSouthernSaversDeals } from './southernSaversCollector';
import { fetchHip2SaveDeals } from './hip2SaveCollector';
import { fetchMoneySavingMomDeals } from './moneySavingMomCollector';
import { fetchDealNewsDeals } from './dealNewsCollector';
import { fetchFreebies } from './freebiesCollector';
import { CollectorResult, IngestionRunSummary, RawDiscoveredDeal, RawDiscoveredCoupon } from './types';
import { stripHtml } from './matchupParser';
import { Deal, PromoCode } from '../../src/types';
import { affiliateNetworkForUrl, isDeadDealHonest, isDeadPromoCodeHonest } from '../../src/utils/dealHonesty';

/** Observed time for a raw item: source publication/API fetch, never
 * re-stamped to ingestion time for old posts. */
export function rawObservedAt(raw: { observedAt?: string; dateCollected?: string }): string {
  return raw.observedAt || raw.dateCollected || '';
}

/** Honest Deal from a raw collector item: scores/confidence/confirmations
 * are null/0 without evidence; affiliate flag from the actual URL. */
export function buildDealFromRaw(raw: RawDiscoveredDeal, id: string): Deal {
  const observed = rawObservedAt(raw);
  const network = affiliateNetworkForUrl(raw.targetUrl);
  return {
    id,
    title: stripHtml(raw.title),
    description: stripHtml(raw.description || ''),
    storeId: raw.storeId || 'store-general',
    storeName: raw.storeName,
    storeLogo: raw.storeLogo || '',
    storeDomain: raw.storeDomain || '',
    code: raw.couponCode,
    dealType: raw.dealType || 'sale',
    discountDisplay: raw.discountDisplay || (raw.currentPrice > 0 ? `$${raw.currentPrice.toFixed(2)}` : 'Price at source'),
    category: raw.category || 'General',
    targetUrl: raw.targetUrl,
    directMerchantUrl: raw.targetUrl,
    isAffiliateLink: !!network,
    affiliateNetwork: network || undefined,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Nationwide & Online',
    freeClassification: raw.freeClassification || (raw.currentPrice === 0 ? '$0_FREE' : 'NOT_FREE'),
    freeRequirementNote: raw.freeRequirementNote,
    originalPrice: raw.originalPrice,
    currentPrice: raw.currentPrice,
    // Pay today vs earn back later vs net — delayed rewards never lower
    // the checkout price. estimatedFinalPrice is the NET only when the
    // source stated earn-back; otherwise it is the checkout price.
    checkoutToday: raw.checkoutToday !== undefined ? raw.checkoutToday : raw.currentPrice,
    earnBack: raw.earnBack !== undefined ? raw.earnBack : null,
    netCost: raw.netCost !== undefined ? raw.netCost : raw.currentPrice,
    estimatedFinalPrice: raw.netCost !== undefined ? raw.netCost : raw.currentPrice,
    sourceName: raw.source,
    sourceUrl: raw.sourceUrl,
    dealScore: null,
    dealScoreLabel: 'Insufficient data',
    dataConfidence: null,
    productName: stripHtml(raw.title),
    productImage: raw.productImage,
    tags: raw.tags || ['Deals', raw.storeName],
    createdAt: observed,
    observedAt: observed || undefined,
    popularityCount: 0,
    verification: {
      status: raw.verificationStatus === 'SOURCE_VERIFIED' ? 'ACTIVE' : 'UNVERIFIED',
      lastChecked: observed,
      lastSuccessful: observed,
      observedAt: observed || undefined,
      method: raw.verificationStatus === 'SOURCE_VERIFIED' ? 'official_api_feed' : 'community_consensus',
      source: raw.source,
      confidenceScore: null,
      userConfirmations: 0,
      userFailureReports: 0,
    },
    expiration: {
      expirationDate: raw.expirationDate || undefined,
      expirationSource: raw.expirationDate ? 'retailer_terms' : 'unknown',
      expirationConfidence: null,
      label: raw.expirationDate ? `Ends ${String(raw.expirationDate).slice(0, 10)}` : 'No expiry on file — pulled after source TTL without re-observation',
      isExpiringSoon: false,
      isExpired: false,
    },
  } as Deal;
}

export function buildCouponFromRaw(raw: RawDiscoveredCoupon, id: string): PromoCode {
  const observed = rawObservedAt(raw);
  const ts = observed ? new Date(observed).getTime() : NaN;
  return {
    id,
    storeName: raw.storeName,
    storeSlug: raw.storeSlug,
    storeLogo: raw.storeLogo || '',
    storeUrl: raw.storeUrl || '#',
    code: raw.code.trim().toUpperCase(),
    discount: raw.discount,
    discountType: raw.discountType,
    discountValue: raw.discountValue,
    minPurchase: raw.minPurchase,
    description: raw.description,
    expirationDate: raw.expirationDate || undefined,
    observedAt: observed || undefined,
    lastVerified: observed ? `Observed ${observed.slice(0, 10)} — not checkout-tested` : 'Not verified — no observation date on file',
    lastVerifiedTimestamp: Number.isFinite(ts) ? ts : 0,
    verificationStatus: 'UNVERIFIED',
    verificationSource: 'COMMUNITY_SUBMISSION',
    isStaffPick: false,
  } as PromoCode;
}


export class FeedManager {
  private isIngesting = false;
  // When the current run started. A background refresh killed by a serverless
  // freeze never reaches its finally block, so without this the flag stays
  // stuck true forever on a warm instance and every later run (incl. the
  // daily cron trigger) returns an empty summary instantly.
  private ingestionStartedAt = 0;
  private lastRunSummary: IngestionRunSummary | null = null;

  public getLastRunSummary(): IngestionRunSummary | null {
    return this.lastRunSummary;
  }

  /**
   * Stale-While-Revalidate check for serverless & idle environments.
   * If data has never been fetched in this instance, it awaits the collection
   * (blocking): a fire-and-forget background run gets killed when Vercel
   * freezes the function after the response, so it never completes and the
   * instance keeps serving only the 65 seed deals. Merely-stale data still
   * refreshes in the background, since the old data is served meanwhile.
   */
  public async ensureFreshData(maxAgeMs: number = 30 * 60 * 1000): Promise<void> {
    const lastRun = this.getLastRunSummary();

    // Snapshot baseline: this instance already serves the full
    // last-known-good deal set bundled at build time (see
    // scripts/generate-deals-snapshot.ts and db.loadSnapshotBaseline).
    // Treat the snapshot as the last run — serve it immediately and refresh
    // in the background when it is stale, instead of blocking the first
    // request on a live ingestion that can fail transiently or time out on
    // a cold instance (which is how a first cold hit used to serve only
    // the ~34 seed deals).
    if (!lastRun && db.snapshotFetchedAt) {
      this.lastRunSummary = {
        runId: `snapshot-${db.snapshotFetchedAt}`,
        timestamp: db.snapshotFetchedAt,
        dealsDiscovered: db.snapshotDealCount,
        dealsCreated: 0,
        dealsUpdated: 0,
        couponsDiscovered: 0,
        couponsCreated: 0,
        couponsUpdated: 0,
        expiredCleaned: 0,
        duplicatesSkipped: 0,
        durationMs: 0,
        sources: []
      };
      const age = Date.now() - new Date(db.snapshotFetchedAt).getTime();
      if (age > maxAgeMs && !this.isIngesting) {
        console.log(`[FeedManager] Snapshot baseline is ${(age / 60000).toFixed(1)}m old, refreshing in background...`);
        this.runIngestion().catch(err => {
          console.warn('[FeedManager] Background refresh warning:', err?.message || err);
        });
      }
      return;
    }

    const hasNeverRun = !lastRun || lastRun.dealsDiscovered === 0;

    if (hasNeverRun && db.deals.length === 0) {
      // First hit in this instance and no deals in memory: collect immediately so response contains live deals
      console.log('[FeedManager] First request on empty instance, collecting live feeds...');
      await this.runIngestion();
    } else {
      const lastTimestamp = lastRun?.timestamp ? new Date(lastRun.timestamp).getTime() : 0;
      const age = Date.now() - lastTimestamp;
      if (hasNeverRun && !this.isIngesting) {
        // Never ran on this instance but seed deals exist: block and collect
        // now, otherwise this instance serves only seeds forever (the old
        // background call was killed by the serverless freeze).
        console.log('[FeedManager] First run on this instance, collecting live feeds (blocking)...');
        await this.runIngestion();
      } else if (age > maxAgeMs && !this.isIngesting) {
        // Stale data detected (> 30 mins): refresh asynchronously in background without blocking user
        console.log(`[FeedManager] Data is ${(age / 60000).toFixed(1)}m old (threshold: ${maxAgeMs / 60000}m), triggering background revalidation...`);
        this.runIngestion().catch(err => {
          console.warn('[FeedManager] Background refresh warning:', err?.message || err);
        });
      }
    }
  }

  /**
   * Execute full ingestion across all free, public feeds.
   * Pure in-memory architecture: fast, resilient, zero-cost, no external DB needed.
   */
  public async runIngestion(): Promise<IngestionRunSummary> {
    if (this.isIngesting) {
      // Watchdog: a run started over 2 minutes ago on a warm instance can
      // never finish — its function was frozen mid-run and the finally block
      // never reset the flag. Treat it as stuck, reset, and run fresh.
      if (Date.now() - this.ingestionStartedAt > 120_000) {
        console.warn('[FeedManager] Stuck ingestion flag detected (started >2m ago), resetting and re-running.');
        this.isIngesting = false;
      } else {
        return this.lastRunSummary || {
        runId: `run-${Date.now()}`,
        timestamp: new Date().toISOString(),
        dealsDiscovered: 0,
        dealsUpdated: 0,
        dealsCreated: 0,
        couponsDiscovered: 0,
        couponsCreated: 0,
        couponsUpdated: 0,
        expiredCleaned: 0,
        duplicatesSkipped: 0,
        durationMs: 0,
        sources: []
        };
      }
    }

    this.isIngesting = true;
    this.ingestionStartedAt = Date.now();
    const startTime = Date.now();
    const runId = `run-${Date.now()}`;
    console.log(`[FeedManager] Running automated deal & coupon collection (${runId})...`);

    let dealsDiscovered = 0;
    let dealsCreated = 0;
    let dealsUpdated = 0;
    let duplicatesSkipped = 0;
    let couponsDiscovered = 0;
    let couponsCreated = 0;
    let couponsUpdated = 0;
    let expiredCleaned = 0;

    const sourceStats: { name: string; deals: number; coupons: number; error?: string }[] = [];

    try {
      // 1. Purge expired offers first
      expiredCleaned = this.purgeExpiredOffers();

      // 2. Fetch live data in parallel from free public sources
      const results: CollectorResult[] = await Promise.all([
        fetchSlickdealsRss(),
        fetchFlippWeeklyAds(),
        fetchSouthernSaversDeals(),
        fetchHip2SaveDeals(),
        fetchMoneySavingMomDeals(),
        fetchDealNewsDeals(),
        fetchFreebies()
      ]);

      // 3. Ingest and deduplicate items
      for (const res of results) {
        sourceStats.push({
          name: res.collectorName,
          deals: res.deals.length,
          coupons: res.coupons.length,
          error: res.error
        });

        dealsDiscovered += res.deals.length;
        couponsDiscovered += res.coupons.length;

        // Process Deals
        for (const rawDeal of res.deals) {
          const outcome = this.processDeal(rawDeal);
          if (outcome === 'created') dealsCreated++;
          else if (outcome === 'updated') dealsUpdated++;
          else if (outcome === 'skipped') duplicatesSkipped++;
        }

        // Process Coupons
        for (const rawCoupon of res.coupons) {
          const outcome = this.processCoupon(rawCoupon);
          if (outcome === 'created') couponsCreated++;
          else if (outcome === 'updated') couponsUpdated++;
          else duplicatesSkipped++;
        }
      }

      const durationMs = Date.now() - startTime;
      this.lastRunSummary = {
        runId,
        timestamp: new Date().toISOString(),
        dealsDiscovered,
        dealsCreated,
        dealsUpdated,
        couponsDiscovered,
        couponsCreated,
        couponsUpdated,
        expiredCleaned,
        duplicatesSkipped,
        durationMs,
        sources: sourceStats
      };

      // Record in memory history for admin dashboard metrics
      db.pipelineRunHistory.unshift({
        timestamp: new Date().toISOString(),
        itemsIngested: dealsCreated + couponsCreated,
        duplicatesFiltered: duplicatesSkipped + dealsUpdated,
        durationMs
      });

      console.log(`[FeedManager] Ingestion complete in ${durationMs}ms:`, {
        discovered: dealsDiscovered,
        created: dealsCreated,
        updated: dealsUpdated,
        couponsCreated,
        expiredCleaned
      });

      return this.lastRunSummary;
    } catch (err: any) {
      console.error('[FeedManager] Error during ingestion:', err);
      const summary: IngestionRunSummary = {
        runId,
        timestamp: new Date().toISOString(),
        dealsDiscovered,
        dealsCreated,
        dealsUpdated,
        couponsDiscovered,
        couponsCreated,
        couponsUpdated,
        expiredCleaned,
        duplicatesSkipped,
        durationMs: Date.now() - startTime,
        sources: sourceStats
      };
      this.lastRunSummary = summary;
      return summary;
    } finally {
      this.isIngesting = false;
    }
  }

  /**
   * Process a single deal: deduplicates, updates existing without creating duplicates, or creates new.
   */
  public processDeal(raw: RawDiscoveredDeal): 'created' | 'updated' | 'skipped' {
    if (raw.isExpired) return 'skipped';
    // Dead on arrival under the shared rule (past expiry, or dateless
    // past source TTL from its real observed/pubDate time) — never ingest.
    if (isDeadDealHonest(buildDealFromRaw(raw, 'probe'))) return 'skipped';

    const normTitle = raw.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    // Free-game giveaways from different sources are the same deal, but
    // each source titles it differently:
    //   GamerPower: "[100% $0 FREE] Strange Antiquities (Epic Games) Giveaway"
    //   CheapShark: "Strange Antiquities (Epic Games Store)"
    //   Epic:       "[100% $0 FREE] Strange Antiquities"
    // Compare the core title (no $0-free prefix, no platform in
    // parentheses, no "Giveaway") so they collapse to one card instead
    // of duplicating. Only for $0 free_offers — never for paid deals.
    const isGiveaway = raw.dealType === 'free_offer' && raw.freeClassification === '$0_FREE';
    // Same freebie from 5 blogs = 1 card: core-title match for any
    // classified free offer, regardless of store guessing differences.
    const isFreeOffer = raw.dealType === 'free_offer' && raw.freeClassification && raw.freeClassification !== 'NOT_FREE';
    const freeCore = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !['free','the','and','with','for','plus','more','score','get'].includes(w)).sort().join(' ');
    const rawFreeCore = isFreeOffer ? freeCore(raw.title) : '';
    const giveawayCore = (t: string) =>
      t.toLowerCase().replace(/^\[100%\s*\$0\s*free\]\s*/, '').replace(/\([^)]*\)/g, ' ').replace(/\bgiveaway\b/g, ' ').replace(/[^a-z0-9]/g, '');
    const rawCore = isGiveaway ? giveawayCore(raw.title) : '';

    // Deduplication check
    const existing = db.deals.find(d => {
      // URL equality = same deal, EXCEPT shared landing pages (every
      // Flipp deal for a store links to that store's weekly-ad page).
      if (raw.targetUrl && d.targetUrl && d.targetUrl === raw.targetUrl && !FLIPP_LANDING_URLS.has(raw.targetUrl)) return true;
      if (raw.couponCode && d.code && d.code.toUpperCase() === raw.couponCode.toUpperCase() && d.storeId === raw.storeId) return true;
      const dNorm = d.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (dNorm === normTitle && d.storeId === raw.storeId) return true;
      if (isGiveaway && rawCore && d.dealType === 'free_offer' && d.freeClassification === '$0_FREE' && giveawayCore(d.title) === rawCore) return true;
      if (isFreeOffer && rawFreeCore && d.dealType === 'free_offer' && freeCore(d.title) === rawFreeCore) return true;
      return false;
    });

    if (existing) {
      // Offer already exists: update price and freshness timestamp without duplicating
      let modified = false;
      if (raw.currentPrice !== existing.currentPrice) {
        existing.currentPrice = raw.currentPrice;
        existing.estimatedFinalPrice = raw.currentPrice;
        modified = true;
      }
      if (raw.originalPrice && raw.originalPrice !== existing.originalPrice) {
        existing.originalPrice = raw.originalPrice;
        modified = true;
      }
      if (raw.discountDisplay && existing.discountDisplay !== raw.discountDisplay) {
        existing.discountDisplay = raw.discountDisplay;
        modified = true;
      }
      // Enrich the expiry when a source supplies a real date the stored
      // deal lacks (e.g. Epic's exact end date for a GamerPower giveaway
      // stored with no date). Never overwrite a real date with none, and
      // never invent one.
      if (raw.expirationDate && !existing.expiration.expirationDate) {
        const expMs = new Date(raw.expirationDate).getTime();
        if (Number.isFinite(expMs) && expMs > Date.now()) {
          existing.expiration.expirationDate = raw.expirationDate;
          existing.expiration.label = `Expires ${new Date(raw.expirationDate).toLocaleDateString()}`;
          existing.expiration.isExpired = false;
          modified = true;
        }
      }

      // A newer/better-classified observation upgrades classification,
      // money split and destination link (product, never source site).
      if (raw.freeClassification && raw.freeClassification !== 'NOT_FREE' && existing.freeClassification === 'NOT_FREE') {
        existing.freeClassification = raw.freeClassification;
        (existing as any).freeRequirementNote = raw.freeRequirementNote;
        modified = true;
      }
      if (raw.targetUrl && existing.targetUrl !== raw.targetUrl && /hip2save|southernsavers|moneysavingmom|freestufffinder|dealnews|slickdeals/i.test(existing.targetUrl || '')) {
        existing.targetUrl = raw.targetUrl;
        existing.directMerchantUrl = raw.targetUrl;
        modified = true;
      }
      if (raw.earnBack !== undefined && (existing as any).earnBack !== raw.earnBack) {
        (existing as any).earnBack = raw.earnBack;
        (existing as any).checkoutToday = raw.checkoutToday;
        (existing as any).netCost = raw.netCost;
        modified = true;
      }
      // Freshness moves only when the source actually re-observed newer
      // (newer pubDate/API fetch) — ingestion alone never re-stamps.
      const observed = rawObservedAt(raw);
      const prev = existing.verification?.lastChecked || '';
      if (observed && (!prev || observed > prev)) {
        existing.verification.lastChecked = observed;
        existing.verification.lastSuccessful = observed;
        (existing as any).observedAt = observed;
        modified = true;
      }
      return modified ? 'updated' : 'skipped';
    }

    // New deal insertion (honest builder: no fabricated scores/counts)
    const dealId = `deal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newDeal = buildDealFromRaw(raw, dealId);

    db.deals.unshift(newDeal);
    return 'created';
  }

  /**
   * Process a single coupon: deduplicates and stores strictly UNVERIFIED unless tested at checkout.
   */
  public processCoupon(raw: RawDiscoveredCoupon): 'created' | 'updated' | 'skipped' {
    const cleanCode = raw.code.trim().toUpperCase();
    const built = buildCouponFromRaw(raw, 'probe');
    if (isDeadPromoCodeHonest(built)) return 'skipped';
    const existing = db.promoCodes.find(c =>
      c.code.toUpperCase() === cleanCode && (c.storeSlug === raw.storeSlug || c.storeName.toLowerCase() === raw.storeName.toLowerCase())
    );
    if (existing) {
      // Only a genuinely newer observation moves the timestamp.
      const observed = rawObservedAt(raw);
      const ts = observed ? new Date(observed).getTime() : NaN;
      if (Number.isFinite(ts) && ts > (existing.lastVerifiedTimestamp || 0)) {
        existing.lastVerifiedTimestamp = ts;
        existing.observedAt = observed;
        existing.lastVerified = `Observed ${observed.slice(0, 10)} — not checkout-tested`;
        return 'updated';
      }
      return 'skipped';
    }
    db.promoCodes.unshift(buildCouponFromRaw(raw, `promo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`));
    return 'created';
  }

  /**
   * Purge expired offers from active catalog.
   */
  public purgeExpiredOffers(): number {
    // Dead deals are pulled, not flagged (user rule Dec 10, 2026).
    return db.purgeDeadDeals();
  }
}

export const feedManager = new FeedManager();
