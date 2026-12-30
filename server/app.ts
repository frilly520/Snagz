import express from 'express';
import dotenv from 'dotenv';
import { db } from './db';
import { pennyService } from './pennyService';
import { priceFinderService } from './priceFinderService';
import { translateSearchIntent, askDealAssistant, analyzeReceipt } from './ai';
import { runIngestionPipeline } from './pipeline';
import { testConnection } from './dbClient';
import { metricsRepository, observationRepository } from './repositories';
import { liveCouponService } from './liveCouponService';
import { feedManager } from './collectors/feedManager';
import { isExpiredDeal } from './seo';
import { isDeadPromoCode } from './deadDeal';
import { sanitizeDeal, sanitizeDeals, dealMoney, AFFILIATE_DISCLOSURE } from '../src/utils/dealHonesty';
import { Deal, StackingBreakdown, UserList, DealAlert, ProductWatchlistItem, UserReport, SavingsLogItem } from '../src/types';

dotenv.config();

const app = express();

// -------------------------------------------------------------
// CORS & SECURITY HEADERS (Ensures compatibility on Vercel & custom domains)
// -------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With, x-matched-path');
  res.setHeader('Access-Control-Max-Age', '86400');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// -------------------------------------------------------------
// REQUEST LOGGING
// -------------------------------------------------------------
app.use((req, res, next) => {
  const start = Date.now();
  const requestPath = req.originalUrl || req.url;
  console.log(`[SNAGZ API] ${req.method} ${requestPath}`);

  res.on('finish', () => {
    const duration = Date.now() - start;
    if (res.statusCode >= 400) {
      console.warn(`[SNAGZ API] ${req.method} ${requestPath} -> Status ${res.statusCode} (${duration}ms)`);
    } else {
      console.log(`[SNAGZ API] ${req.method} ${requestPath} -> Status ${res.statusCode} (${duration}ms)`);
    }
  });

  next();
});

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------

// Health check (Works at both /api/health and /health)
const healthHandler = async (req: express.Request, res: express.Response) => {
  const pennyHealth = pennyService.getHealth ? pennyService.getHealth() : null;
  const dbStatus = await testConnection();
  res.json({
    status: 'ok',
    deployment: process.env.VERCEL ? 'Vercel Serverless Function' : 'Node.js Container / Dev Server',
    environment: process.env.NODE_ENV || 'development',
    time: new Date().toISOString(),
    totalDeals: db.getLiveCounts().total,
    cvsDealCount: db.getLiveCounts().cvs,
    totalStores: db.stores.length,
    pennyItemsCount: pennyHealth?.currentItemCount || 0,
    aiConfigured: !!process.env.GEMINI_API_KEY,
    database: {
      isConfigured: dbStatus.isConfigured,
      isConnected: dbStatus.isConnected,
      connectionType: dbStatus.connectionType,
      error: dbStatus.error
    },
    serverVersion: '1.2.0'
  });
};

app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// AI & API Key Status Check (Confirms secure server-side proxy architecture)
app.get('/api/ai/status', (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY;
  const key = process.env.GEMINI_API_KEY;
  res.json({
    status: 'ok',
    aiEnabled: hasKey,
    provider: 'Google Gemini 3.7 Flash & 2.5 Flash',
    proxyArchitecture: 'Secure Server-Side Node.js Proxy',
    clientExposure: 'NONE (Keys safely sealed server-side; zero browser exposure)',
    keyConfigured: hasKey,
    maskedKey: hasKey && key && key.length > 8 ? `${key.substring(0, 4)}...${key.substring(key.length - 4)}` : null
  });
});

// -------------------------------------------------------------
// LIVE COUPON RADAR (Krazy Coupon Lady & Koupons.ai Real-Time Data)
// -------------------------------------------------------------

// POST /api/live-deals/scan
app.post('/api/live-deals/scan', async (req, res) => {
  try {
    const { query } = req.body || {};
    const searchQuery = query || 'hottest coupon matchups Krazy Coupon Lady Koupons.ai moneymakers';
    const result = await liveCouponService.fetchLiveDeals(searchQuery);

    if (result.deals && result.deals.length > 0) {
      result.deals = sanitizeDeals(result.deals as any[]);
      const existingIds = new Set(db.deals.map(d => d.id));
      const freshDeals = result.deals.filter(d => !existingIds.has(d.id));
      db.deals = [...freshDeals, ...db.deals];
    }

    res.json({
      success: true,
      deals: result.deals,
      sourceSummary: result.sourceSummary,
      searchQuery: result.searchQuery,
      timestamp: result.timestamp,
      totalDealsInDb: db.deals.length
    });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/live-deals/scan:', err);
    res.status(500).json({ error: err.message || 'Failed to scan live deals' });
  }
});

// GET /api/live-deals
app.get('/api/live-deals', async (req, res) => {
  try {
    const { q } = req.query as Record<string, string>;
    const searchQuery = q || 'top coupon matchups this week Krazy Coupon Lady';
    const result = await liveCouponService.fetchLiveDeals(searchQuery);

    if (result.deals && result.deals.length > 0) {
      result.deals = sanitizeDeals(result.deals as any[]);
      const existingIds = new Set(db.deals.map(d => d.id));
      const freshDeals = result.deals.filter(d => !existingIds.has(d.id));
      db.deals = [...freshDeals, ...db.deals];
    }

    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/live-deals:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch live deals' });
  }
});

// -------------------------------------------------------------
// SNAGZ PENNY LIST API ENDPOINTS
// -------------------------------------------------------------

// GET /api/penny
app.get('/api/penny', async (req, res) => {
  try {
    const { retailerId, category, status, sort, q, zip, activeOnly } = req.query as Record<string, string>;
    const result = await pennyService.getPennyItems({
      retailerId,
      category,
      status,
      sort,
      q,
      zip,
      activeOnly: activeOnly === 'true'
    });
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/penny:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch penny items' });
  }
});

// GET /api/penny/health
app.get('/api/penny/health', (req, res) => {
  try {
    const health = pennyService.getHealth();
    res.json(health);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/penny/health:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch penny list health' });
  }
});

// GET /api/penny/dollar-general
app.get('/api/penny/dollar-general', async (req, res) => {
  try {
    const { category, sort, q } = req.query as Record<string, string>;
    const result = await pennyService.getPennyItems({
      retailerId: 'store-dollargeneral',
      category,
      sort,
      q
    });
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/penny/dollar-general:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch Dollar General penny list' });
  }
});

// GET /api/penny/:id
app.get('/api/penny/:id', async (req, res) => {
  try {
    const item = await pennyService.getPennyItemById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Penny item not found' });
    }
    res.json(item);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/penny/:id:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch penny item' });
  }
});

// POST /api/penny/report
app.post('/api/penny/report', async (req, res) => {
  try {
    const report = req.body;
    if (!report.productName || !report.upc || !report.retailerId) {
      return res.status(400).json({ error: 'Product name, UPC, and retailer are required.' });
    }
    const result = await pennyService.submitReport(report);
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/penny/report:', err);
    res.status(500).json({ error: err.message || 'Failed to submit penny report' });
  }
});

// POST /api/penny/:id/feedback
app.post('/api/penny/:id/feedback', async (req, res) => {
  try {
    const { feedbackType, notes } = req.body;
    if (!feedbackType) {
      return res.status(400).json({ error: 'Feedback type is required.' });
    }
    const result = await pennyService.submitFeedback(req.params.id, feedbackType, notes);
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/penny/:id/feedback:', err);
    res.status(500).json({ error: err.message || 'Failed to submit feedback' });
  }
});

// Helper: Convert PennyItem to first-class Deal representation with 1¢ badge and breakdown
function pennyItemToDeal(p: any): Deal {
  return sanitizeDeal({
    id: `deal-penny-${p.id}`,
    title: `[1¢ PENNY FIND] ${p.productName} (${p.brand})`,
    description: `${p.status === 'CONFIRMED_PENNY' ? 'Reported 1¢ penny' : 'Reported 1¢ clearance'}: Reported ringing up at $0.01 at ${p.retailerName} (last verified ${String(p.lastVerifiedTimestamp || '').slice(0, 10) || 'date not on file'}; scan to confirm). UPC: ${p.upc}. ${p.seasonalInfo ? `Markdown identifier: ${p.seasonalInfo}.` : ''} ${p.sourceEvidence}`,
    storeId: p.retailerId,
    storeName: p.retailerName,
    storeLogo: p.retailerLogo,
    storeDomain: p.retailerDomain,
    dealType: 'CLEARANCE',
    discountDisplay: '$0.01 PENNY FIND (99.9% OFF)',
    category: p.category === 'All' ? 'General' : p.category,
    subcategory: p.seasonalInfo || 'Penny Clearance',
    retailerCategory: 'GENERAL RETAIL',
    targetUrl: p.sourceUrl || 'https://www.dollargeneral.com',
    directMerchantUrl: p.sourceUrl || 'https://www.dollargeneral.com',
    isAffiliateLink: false,
    channel: p.availability === 'ONLINE' ? 'ONLINE' : 'IN_STORE',
    geoAvailabilityText: p.availabilityDetails || 'Nationwide participating stores at checkout',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: p.previousPrice,
    currentPrice: 0.01,
    estimatedFinalPrice: 0.01,
    outOfPocketPrice: 0.01,
    estimatedSavingsDollar: Number((p.previousPrice - 0.01).toFixed(2)),
    estimatedSavingsPercent: 99.9,
    dealScore: null,
    dealScoreLabel: 'Insufficient data',
    dataConfidence: null,
    upc: p.upc,
    productName: p.productName,
    productImage: p.productImage,
    isFeatured: p.status === 'CONFIRMED_PENNY',
    isPennyDeal: true,
    verification: {
      status: p.status === 'NO_LONGER_ACTIVE' ? 'EXPIRED' : 'ACTIVE',
      lastChecked: p.lastVerifiedTimestamp,
      lastSuccessful: p.lastVerifiedTimestamp,
      method: 'community_consensus',
      confidenceScore: null,
      source: p.source,
      userConfirmations: p.userFeedbackStats?.rangUpPennyCount || 0,
      userFailureReports: p.userFeedbackStats?.didntWorkCount || 0
    },
    expiration: {
      label: 'No expiry on file — penny report pulled after TTL without re-verification',
      isExpiringSoon: false,
      isExpired: p.status === 'NO_LONGER_ACTIVE',
      expirationSource: 'unknown',
      expirationConfidence: null
    },
    savingsRecipe: {
      whatToBuy: `1x ${p.productName} (UPC: ${p.upc})`,
      quantityRequired: 1,
      regularUnitPrice: p.previousPrice,
      regularTotalPrice: p.previousPrice,
      saleUnitPrice: 0.01,
      saleTotalPrice: 0.01,
      coupons: [],
      totalCouponsDiscount: 0,
      outOfPocketToday: 0.01,
      rewardsEarned: [],
      totalRewardsEarned: 0,
      cashbackRebates: [],
      totalCashbackRebates: 0,
      effectiveNetCost: 0.01,
      effectiveNetPerUnit: 0.01,
      isMoneyMaker: false,
      stepByStepInstructions: [
        {
          stepNumber: 1,
          instruction: `Locate ${p.productName} on store shelves or clearance endcaps at ${p.retailerName}. Confirm barcode UPC matches "${p.upc}".`,
          highlightedTip: `${p.seasonalInfo || 'Check discount dot / symbol on tag'}. Scan with the Dollar General app barcode scanner to verify.`
        },
        {
          stepNumber: 2,
          instruction: `Bring item to register. Cashier scans barcode; register display confirms final subtotal of exactly $0.01.`,
          highlightedTip: 'Penny pricing can vary by location and may be corrected or removed by the retailer. Verify the price at checkout.'
        },
        {
          stepNumber: 3,
          instruction: `Complete purchase for 1 cent (+ local sales tax).`,
          highlightedTip: 'Keep register receipt to verify and report confirmation in SNAGZ.'
        }
      ]
    },
    tags: ['1¢ Penny Find', 'Dollar General', 'Penny List', p.brand, p.category],
    createdAt: p.lastVerifiedTimestamp || '',
    popularityCount: 0
  } as Deal);
}

// GET /api/deals
app.get('/api/deals', async (req, res) => {
  try {
    // Stale-While-Revalidate: trigger feedManager.ensureFreshData() if last ingestion > 30 mins
    await feedManager.ensureFreshData(30 * 60 * 1000);

    const {
      q,
      category,
      retailerCategory,
      storeId,
      freeType,
      freeOnly,
      dealType,
      weeklyAdOnly,
      moneyMakerOnly,
      recipesOnly,
      sort = 'best_deal',
      minScore,
      minConfidence,
      expiringOnly,
      featuredOnly,
      channel,
      localOnly,
      zip
    } = req.query as Record<string, string>;

    // Canonical live set (db.getLiveDeals): dead/TTL-expired pulled,
    // CVS ecosystem merged, duplicates collapsed, sanitized. Counts in
    // this response, /api/stores, /api/categories and SEO all derive
    // from this same set, so CVS counts agree everywhere.
    const counts = db.getLiveCounts();
    let results = db.getLiveDeals();
    const view = (req.query as Record<string, string>).view;
    if (view === 'homepage') {
      // Homepage = category/store click targets only, no item dump.
      return res.json({
        view: 'homepage',
        count: counts.total,
        totalLiveDeals: counts.total,
        cvsDealCount: counts.cvs,
        categoryCounts: counts.byCategory,
        storeCounts: counts.byStoreId,
        categories: Object.entries(counts.byCategory).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
        stores: db.getLiveStores().filter(st => st.dealCount > 0).map(st => ({ id: st.id, name: st.name, slug: st.slug, dealCount: st.dealCount })),
        deals: []
      });
    }

    // Free filtering
    if (freeOnly === 'true') {
      // FREE = checkout today is truly $0.
      results = results.filter(d => dealMoney(d).isTrulyFree);
    }
    if (freeType && freeType !== 'ALL') {
      results = results.filter(d => d.freeClassification === freeType);
    }

    // Money Maker filter
    if (moneyMakerOnly === 'true') {
      results = results.filter(d => d.isMoneyMaker || (d.moneyMakerAmount && d.moneyMakerAmount > 0));
    }

    // Savings Recipe filter
    if (recipesOnly === 'true') {
      results = results.filter(d => !!d.savingsRecipe || d.dealType === 'EXTRABUCKS');
    }

    // Deal Type filtering
    if (dealType && dealType !== 'ALL') {
      results = results.filter(d => d.dealType === dealType);
    }

    // Weekly Ad filter
    if (weeklyAdOnly === 'true') {
      results = results.filter(d => d.isWeeklyAdDeal || d.weeklyAdInfo);
    }

    // Store filtering
    if (storeId) {
      results = results.filter(d => d.storeId === storeId || d.storeDomain === storeId);
    }

    // Retailer Category filtering
    if (retailerCategory && retailerCategory !== 'All' && retailerCategory !== 'ALL') {
      results = results.filter(d => d.retailerCategory === retailerCategory);
    }

    // General Category filtering
    if (category && category !== 'All' && category !== 'ALL') {
      results = results.filter(d => 
        d.category.toLowerCase() === category.toLowerCase() || 
        d.subcategory?.toLowerCase() === category.toLowerCase() ||
        d.retailerCategory === category
      );
    }

    // Channel filtering
    if (channel && channel !== 'ALL') {
      results = results.filter(d => d.channel === channel || d.channel === 'ONLINE_AND_IN_STORE');
    }

    // Local deals / ZIP code filtering
    if (localOnly === 'true') {
      results = results.filter(d => d.isLocalOnly || d.channel === 'IN_STORE');
    }
    if (zip && zip.trim()) {
      const cleanZip = zip.trim();
      results = results.map(d => {
        if (d.localStoreLocations && d.localStoreLocations.some(l => l.zipCode.startsWith(cleanZip.substring(0, 3)))) {
          return { ...d, isLocalOnly: true };
        }
        return d;
      });
    }

    // Score filtering
    if (minScore) {
      const min = parseFloat(minScore);
      if (!isNaN(min)) results = results.filter(d => d.dealScore !== null && d.dealScore >= min);
    }

    // Data Confidence filtering
    if (minConfidence) {
      const minC = parseFloat(minConfidence);
      if (!isNaN(minC)) results = results.filter(d => d.dataConfidence !== null && d.dataConfidence >= minC);
    }

    // Expiring soon only
    if (expiringOnly === 'true') {
      results = results.filter(d => d.expiration.isExpiringSoon);
    }

    // Featured
    if (featuredOnly === 'true') {
      results = results.filter(d => d.isFeatured);
    }

    // Store-First Search Intent Check
    let matchedRetailer: any = null;
    if (q && q.trim()) {
      const query = q.toLowerCase().trim();

      // Check if user specifically queried a retailer name (e.g. "CVS", "Walmart", "Home Depot", "Kroger")
      matchedRetailer = db.stores.find(s => 
        s.name.toLowerCase() === query ||
        s.slug === query ||
        query.includes(s.name.toLowerCase()) ||
        s.name.toLowerCase().includes(query)
      );

      results = results.filter(d =>
        d.title.toLowerCase().includes(query) ||
        d.description.toLowerCase().includes(query) ||
        d.storeName.toLowerCase().includes(query) ||
        (d.productName && d.productName.toLowerCase().includes(query)) ||
        (d.code && d.code.toLowerCase().includes(query)) ||
        (d.upc && d.upc.includes(query)) ||
        d.tags.some(t => t.toLowerCase().includes(query))
      );

      // If query matches penny terms, inject matching penny deals from pennyService
      if (query.includes('penny') || query.includes('1 cent') || query.includes('0.01') || query.includes('dollar general') || query.includes('cleaning') || query.includes('hoodie') || query.includes('skillet')) {
        const pennyRes = pennyService.getPennyItemsSync ? pennyService.getPennyItemsSync({ q: query, activeOnly: true }) : null;
        if (pennyRes && pennyRes.items) {
          const pennyDeals = sanitizeDeals(pennyRes.items.map(p => pennyItemToDeal(p)) as any[]) as Deal[];
          results = [...pennyDeals, ...results];
        }
      }
    }

    // Sorting
    switch (sort) {
      case 'money_maker':
        results.sort((a, b) => {
          const aMM = a.isMoneyMaker ? (a.moneyMakerAmount || 1) : -1;
          const bMM = b.isMoneyMaker ? (b.moneyMakerAmount || 1) : -1;
          if (bMM !== aMM) return bMM - aMM;
          return (b.dealScore || 0) - (a.dealScore || 0);
        });
        break;
      case 'lowest_net':
        results.sort((a, b) => {
          const aNet = a.savingsRecipe?.effectiveNetCost ?? a.estimatedFinalPrice ?? a.currentPrice ?? 999;
          const bNet = b.savingsRecipe?.effectiveNetCost ?? b.estimatedFinalPrice ?? b.currentPrice ?? 999;
          return aNet - bNet;
        });
        break;
      case 'biggest_savings':
        results.sort((a, b) => (b.estimatedSavingsDollar || 0) - (a.estimatedSavingsDollar || 0));
        break;
      case 'highest_discount':
        results.sort((a, b) => (b.estimatedSavingsPercent || 0) - (a.estimatedSavingsPercent || 0));
        break;
      case 'newest':
        results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'expiring_soon':
        results.sort((a, b) => {
          if (a.expiration.isExpiringSoon && !b.expiration.isExpiringSoon) return -1;
          if (!a.expiration.isExpiringSoon && b.expiration.isExpiringSoon) return 1;
          return (b.dealScore || 0) - (a.dealScore || 0);
        });
        break;
      case 'most_popular':
        results.sort((a, b) => (b.popularityCount || 0) - (a.popularityCount || 0));
        break;
      case 'recently_verified':
        results.sort((a, b) => new Date(b.verification.lastChecked).getTime() - new Date(a.verification.lastChecked).getTime());
        break;
      case 'best_deal':
      default:
        // If a store was specifically searched, prioritize that retailer's circulars and deals
        results.sort((a, b) => {
          if (matchedRetailer) {
            const aIsStore = a.storeId === matchedRetailer.id || a.storeName.toLowerCase().includes(matchedRetailer.name.toLowerCase());
            const bIsStore = b.storeId === matchedRetailer.id || b.storeName.toLowerCase().includes(matchedRetailer.name.toLowerCase());
            if (aIsStore && !bIsStore) return -1;
            if (!aIsStore && bIsStore) return 1;
          }
          const ma = dealMoney(a); const mb = dealMoney(b);
          return (ma.net ?? 9999) - (mb.net ?? 9999) || (ma.checkoutToday ?? 9999) - (mb.checkoutToday ?? 9999);
        });
        break;
    }

    res.json({
      count: results.length,
      totalLiveDeals: counts.total,
      cvsDealCount: counts.cvs,
      storeCounts: counts.byStoreId,
      categoryCounts: counts.byCategory,
      affiliateDisclosure: AFFILIATE_DISCLOSURE,
      matchedRetailer: matchedRetailer ? {
        id: matchedRetailer.id,
        name: matchedRetailer.name,
        logo: matchedRetailer.logo,
        category: matchedRetailer.category,
        retailerCategory: matchedRetailer.retailerCategory,
        weeklyAdUrl: matchedRetailer.weeklyAdUrl,
        loyaltyPerks: matchedRetailer.loyaltyPerks
      } : null,
      deals: results
    });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/deals:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch deals' });
  }
});

// GET /api/best-deal (Determines the single top-ranked best deal with deep mathematical analysis)
app.get('/api/best-deal', (req, res) => {
  try {
    const { q, category } = req.query as Record<string, string>;
    const best = db.findBestDeal(q, category);
    
    if (!best) {
      return res.status(404).json({ error: 'No matching deals available for best deal calculation' });
    }

    const money = dealMoney(best);
    res.json({
      bestDeal: best,
      evaluation: {
        isRankOne: true,
        productTarget: best.productName || best.title,
        regularPrice: best.originalPrice ?? null,
        currentPrice: best.currentPrice ?? null,
        couponDiscount: best.stacking?.components.find(c => c.type === 'store_coupon')?.discountAmount ?? null,
        cashbackDiscount: best.stacking?.components.find(c => c.type === 'cashback')?.discountAmount ?? null,
        shippingCost: null, // unknown stays unknown, never $0
        estimatedEffectivePrice: money.net,
        checkoutToday: money.checkoutToday,
        earnBack: money.earnBack,
        priceLabel: money.label,
        estimatedTotalSavings: best.estimatedSavingsDollar ?? null,
        savingsPercentage: best.estimatedSavingsPercent ?? null,
        whyBestDealExplanation: `Lowest true net cost in the live set: ${money.label}. Ranked by net cost, then checkout today. Zero affiliate bias.`,
        whyBestDealBullets: [
          money.label,
          best.dataConfidence === null ? 'Data confidence: insufficient data (no trust evidence on file)' : `Data confidence: ${best.dataConfidence}%`,
          best.expiration.label,
          ...(best.stackWarnings || [])
        ],
        historicalRecordNote: 'Price history: insufficient data',
        independentDealScore: best.dealScore,
        independentDataConfidence: best.dataConfidence,
        affiliateCommissionBiased: false,
        competingOffers: []
      }
    });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/best-deal:', err);
    res.status(500).json({ error: err.message || 'Failed to calculate best deal' });
  }
});

// GET /api/alerts/price-drops (Price Drop + Coupon combination alert stream)
app.get('/api/alerts/price-drops', (req, res) => {
  // Only serve fresh alerts — see server/api/[...path].ts for why: alerts
  // older than 7 days are stale and must never stick on the bell forever.
  const fresh = (db.priceDropAlerts || []).filter(a => {
    const t = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    return !isNaN(t) && Date.now() - t < 7 * 24 * 60 * 60 * 1000;
  });
  res.json(fresh);
});

// GET /api/savings-tracker (Personal Savings Dashboard & Audit Stats)
app.get('/api/savings-tracker', (req, res) => {
  res.json(db.savingsTracker);
});

// POST /api/savings-tracker/confirm (Confirm savings and update personal dashboard + community feedback)
app.post('/api/savings-tracker/confirm', (req, res) => {
  try {
    const { dealId, amountSaved, couponCode } = req.body;
    const savedVal = Math.max(0, parseFloat(amountSaved) || 10);
    const deal = db.deals.find(d => d.id === dealId);

    // Update SNAGZ Savings Tracker State
    db.savingsTracker.confirmedSavingsTotal = Number((db.savingsTracker.confirmedSavingsTotal + savedVal).toFixed(2));
    db.savingsTracker.savingsThisMonth = Number((db.savingsTracker.savingsThisMonth + savedVal).toFixed(2));
    db.savingsTracker.savingsThisYear = Number((db.savingsTracker.savingsThisYear + savedVal).toFixed(2));
    db.savingsTracker.couponsUsedCount += 1;

    const logEntry: SavingsLogItem = {
      id: `log-${Date.now()}`,
      dealId: dealId || 'custom-deal',
      dealTitle: deal?.title || 'Confirmed Coupon Checkout',
      storeName: deal?.storeName || 'Online Retailer',
      storeLogo: deal?.storeLogo,
      amountSaved: savedVal,
      couponCode: couponCode || deal?.code,
      type: 'confirmed',
      date: new Date().toISOString()
    };

    db.savingsTracker.history.unshift(logEntry);

    // Update achievements
    for (const ach of db.savingsTracker.achievements) {
      if (ach.id === 'ach-first-coupon') ach.unlocked = true;
      if (ach.id === 'ach-100-saved' && db.savingsTracker.confirmedSavingsTotal >= 100) ach.unlocked = true;
      if (ach.id === 'ach-500-saved' && db.savingsTracker.confirmedSavingsTotal >= 500) ach.unlocked = true;
    }

    // Update deal verification confirmations
    if (deal) {
      // A user confirmation is evidence; it does not re-stamp the
      // source observation or invent a confidence score.
      deal.evidence = { ...(deal.evidence || {}), userConfirmations: (deal.evidence?.userConfirmations || 0) + 1 };
      deal.verification.userConfirmations = deal.evidence.userConfirmations;
    }

    res.json({
      success: true,
      savingsTracker: db.savingsTracker,
      newLog: logEntry
    });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/savings-tracker/confirm:', err);
    res.status(500).json({ error: err.message || 'Failed to confirm savings' });
  }
});

// GET /api/settings/privacy
app.get('/api/settings/privacy', (req, res) => {
  res.json({
    settings: db.privacySettings,
    searchHistory: db.searchHistory
  });
});

// POST /api/settings/privacy
app.post('/api/settings/privacy', (req, res) => {
  db.privacySettings = {
    ...db.privacySettings,
    ...req.body
  };
  res.json({ success: true, settings: db.privacySettings });
});

// POST /api/privacy/clear-history
app.post('/api/privacy/clear-history', (req, res) => {
  db.searchHistory = [];
  res.json({ success: true, message: 'Search history cleared successfully' });
});

// POST /api/privacy/purge-data
app.post('/api/privacy/purge-data', (req, res) => {
  db.searchHistory = [];
  db.savedDealIds.clear();
  db.userLists = [];
  db.watchlist = [];
  res.json({ success: true, message: 'All personal lists, search history, and saved data purged.' });
});

// POST /api/shopping-trip/optimize
app.post('/api/shopping-trip/optimize', (req, res) => {
  try {
    const { items = [], mode = 'MAXIMUM_SAVINGS' } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ error: 'Please provide at least one item' });
    }
    const result = db.optimizeShoppingTrip(items, mode);
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/shopping-trip/optimize:', err);
    res.status(500).json({ error: err.message || 'Failed to optimize shopping trip' });
  }
});

// POST /api/deals/compare
app.post('/api/deals/compare', (req, res) => {
  try {
    const { dealIds = [] } = req.body;
    const result = db.compareDeals(dealIds);
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/deals/compare:', err);
    res.status(500).json({ error: err.message || 'Failed to compare deals' });
  }
});

// GET /api/price-history?dealId=<id> — real observed points only.
// Returns provenance-carrying observations from price_observations;
// empty array = insufficient data (client renders that state, never
// fabricated history). The in-memory DB stub returns no rows until a
// real database is configured.
app.get('/api/price-history', async (req, res) => {
  try {
    const dealId = String(req.query.dealId || '');
    if (!dealId) return res.status(400).json({ error: 'dealId required', observations: [] });
    const deal: any = db.getLiveDeals().find((d: any) => d.id === dealId);
    const productId = deal?.productId || dealId;
    const rows = await observationRepository.getHistoryForProduct(productId, 50);
    const observations = (rows || [])
      .filter((r: any) => r && r.observed_at && typeof r.observed_price === 'number' && r.source)
      .map((r: any) => ({
        observed_at: r.observed_at,
        observed_price: r.observed_price,
        retailer_id: r.retailer_id,
        source: r.source,
      }));
    res.json({ dealId, observations });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/price-history:', err);
    res.json({ dealId: String(req.query.dealId || ''), observations: [] });
  }
});

// GET /api/deals/:id
app.get('/api/deals/:id', (req, res) => {
  const deal = db.getLiveDeals().find(d => d.id === req.params.id);
  if (!deal) {
    return res.status(404).json({ error: 'Deal not found' });
  }
  res.json(deal);
});

// POST /api/deals/:id/vote (Community verification confirmation)
app.post('/api/deals/:id/vote', (req, res) => {
  const { voteType } = req.body; // 'works' | 'doesnt_work'
  const deal = db.getLiveDeals().find(d => d.id === req.params.id);
  if (!deal) {
    return res.status(404).json({ error: 'Deal not found' });
  }

  deal.evidence = { ...(deal.evidence || {}) };
  if (voteType === 'works') {
    deal.evidence.userConfirmations = (deal.evidence.userConfirmations || 0) + 1;
    deal.verification.userConfirmations = deal.evidence.userConfirmations;
  } else {
    deal.evidence.userFailureReports = (deal.evidence.userFailureReports || 0) + 1;
    deal.verification.userFailureReports = deal.evidence.userFailureReports;
    if (deal.verification.userFailureReports >= 3) {
      deal.verification.status = 'POSSIBLY_EXPIRED';
    }
  }

  res.json({
    success: true,
    userConfirmations: deal.verification.userConfirmations,
    userFailureReports: deal.verification.userFailureReports,
    confidenceScore: deal.verification.confidenceScore,
    status: deal.verification.status
  });
});

// POST /api/deals/:id/report (Detailed multi-type issue report)
app.post('/api/deals/:id/report', (req, res) => {
  const { reportType, comment, savedAmountReported } = req.body;
  const deal = db.getLiveDeals().find(d => d.id === req.params.id);
  if (!deal) {
    return res.status(404).json({ error: 'Deal not found' });
  }

  const newReport: UserReport = {
    id: `rep-${Date.now()}`,
    dealId: deal.id,
    dealTitle: deal.title,
    storeName: deal.storeName,
    reportType: reportType || 'doesnt_work',
    comment: comment || '',
    savedAmountReported: savedAmountReported ? parseFloat(savedAmountReported) : undefined,
    userIpOrId: req.ip || 'anon-user',
    createdAt: new Date().toISOString(),
    status: 'pending'
  };

  db.reports.unshift(newReport);
  deal.evidence = { ...(deal.evidence || {}) };
  if (reportType === 'works') {
    deal.evidence.userConfirmations = (deal.evidence.userConfirmations || 0) + 1;
    deal.verification.userConfirmations = deal.evidence.userConfirmations;
  } else {
    deal.evidence.userFailureReports = (deal.evidence.userFailureReports || 0) + 1;
    deal.verification.userFailureReports = deal.evidence.userFailureReports;
  }

  res.json({ success: true, report: newReport });
});

// GET /api/stores
app.get('/api/stores', (req, res) => {
  const { category, retailerCategory, hasWeeklyAd, q } = req.query as Record<string, string>;
  const live = db.getLiveDeals();
  let stores = db.getLiveStores().map(s => ({
    ...s,
    isFollowed: db.followedStoreIds.has(s.id),
    hasActiveWeeklyAd: live.some(d => d.storeId === s.id && (d.isWeeklyAdDeal || d.weeklyAdInfo))
  }));
  if (retailerCategory && retailerCategory !== 'ALL' && retailerCategory !== 'All') {
    stores = stores.filter(s => s.retailerCategory === retailerCategory);
  }
  if (category && category !== 'ALL' && category !== 'All') {
    stores = stores.filter(s => s.category.toLowerCase().includes(category.toLowerCase()));
  }
  if (hasWeeklyAd === 'true') stores = stores.filter(s => s.hasActiveWeeklyAd);
  if (q && q.trim()) {
    const query = q.toLowerCase().trim();
    stores = stores.filter(s => s.name.toLowerCase().includes(query) || s.category.toLowerCase().includes(query));
  }
  res.json(stores);
});

app.get('/api/stores/:id', (req, res) => {
  const store = db.getLiveStores().find(s => s.id === req.params.id || s.slug === req.params.id);
  if (!store) return res.status(404).json({ error: 'Store not found' });
  const storeDeals = db.getLiveDeals().filter(d => d.storeId === store.id || d.storeDomain === store.domain);
  res.json({
    store: { ...store, isFollowed: db.followedStoreIds.has(store.id), dealCount: storeDeals.length },
    deals: storeDeals,
    locations: db.locations.filter(l => l.storeId === store.id),
    loyaltyProgram: db.loyaltyPrograms.find(p => p.storeId === store.id)
  });
});

// GET /api/locations (Find store locations by ZIP or storeId)
app.get('/api/locations', (req, res) => {
  const { zip, storeId } = req.query as Record<string, string>;
  const locs = db.getLocations(zip, storeId);
  res.json({ count: locs.length, locations: locs });
});

// GET /api/loyalty-programs (Get all store loyalty programs)
app.get('/api/loyalty-programs', (req, res) => {
  res.json(db.loyaltyPrograms);
});

// POST /api/loyalty-programs/:id/toggle (Toggle user enrollment)
app.post('/api/loyalty-programs/:id/toggle', (req, res) => {
  const enrolled = db.toggleLoyaltyEnrollment(req.params.id);
  res.json({ success: true, userEnrolled: enrolled });
});

// POST /api/stores/:id/follow
app.post('/api/stores/:id/follow', (req, res) => {
  const { id } = req.params;
  const isFollowed = db.followedStoreIds.has(id);
  if (isFollowed) {
    db.followedStoreIds.delete(id);
  } else {
    db.followedStoreIds.add(id);
  }
  res.json({ isFollowed: !isFollowed });
});

// GET /api/categories
app.get('/api/categories', (req, res) => {
  const counts = db.getLiveCounts();
  res.json(Object.entries(counts.byCategory).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count));
});

// -------------------------------------------------------------
// PROMO CODES API (unverified unless checkout-tested; see dealHonesty)
// -------------------------------------------------------------
app.get('/api/promo-codes', async (req, res) => {
  // Stale-While-Revalidate: trigger feedManager.ensureFreshData() if last ingestion > 30 mins
  await feedManager.ensureFreshData(30 * 60 * 1000);

  const q = (req.query.q as string || '').toLowerCase().trim();
  const store = (req.query.store as string || '').toLowerCase().trim();
  const filter = (req.query.filter as string || 'All').trim();
  const verifiedOnly = req.query.verifiedOnly === 'true'; // default: show all live, honestly labeled

  let results = db.getLivePromoCodes();

  // Store filter
  if (store && store !== 'all') {
    results = results.filter(p => 
      p.storeSlug.toLowerCase() === store || 
      p.storeName.toLowerCase().includes(store)
    );
  }

  // Verified only filter
  if (verifiedOnly) {
    results = results.filter(p => p.verificationStatus === 'VERIFIED');
  }

  // Search filter
  if (q) {
    results = results.filter(p => 
      p.storeName.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.discount.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.restrictions && p.restrictions.toLowerCase().includes(q))
    );
  }

  // Category / Discount filter
  if (filter && filter !== 'All') {
    if (filter === '20%+ Off') {
      results = results.filter(p => (p.discountType === 'PERCENT_OFF' || p.discountType === 'CLEARANCE') && (p.discountValue || 0) >= 20);
    } else if (filter === '$ Off') {
      results = results.filter(p => p.discountType === 'DOLLAR_OFF');
    } else if (filter === 'Free Shipping') {
      results = results.filter(p => p.discountType === 'FREE_SHIPPING');
    } else if (filter === 'New Customers') {
      results = results.filter(p => p.discountType === 'NEW_CUSTOMER');
    } else if (filter === 'Clearance') {
      results = results.filter(p => p.discountType === 'CLEARANCE');
    } else if (filter === 'Expiring Soon') {
      const thirtyDaysFromNow = Date.now() + 30 * 24 * 60 * 60 * 1000;
      results = results.filter(p => {
        if (!p.expirationDate) return false;
        const exp = new Date(p.expirationDate).getTime();
        return !isNaN(exp) && exp <= thirtyDaysFromNow;
      });
    }
  }

  // Extract unique store names for filtering
  const stores = Array.from(new Set(results.map(p => p.storeName))).sort();

  res.json({
    count: results.length,
    promoCodes: results,
    stores
  });
});

app.get('/api/promo-codes/:id', (req, res) => {
  const promo = db.getLivePromoCodes().find(p => p.id === req.params.id);
  if (!promo || isDeadPromoCode(promo)) {
    return res.status(404).json({ error: 'Promo code not found' });
  }
  res.json(promo);
});

// -------------------------------------------------------------
// UNIVERSAL PRICE FINDER API ENDPOINTS
// -------------------------------------------------------------

// GET /api/price-finder/search (Search and compare prices across all US retailers)
app.get('/api/price-finder/search', async (req, res) => {
  try {
    const { q, category, condition, sellerType, inStockOnly, sort } = req.query as Record<string, string>;
    const result = await priceFinderService.search({
      q,
      category,
      condition: condition as any,
      sellerType: sellerType as any,
      inStockOnly: inStockOnly !== 'false',
      sort: sort as any
    });
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/price-finder/search:', err);
    res.status(500).json({ error: err.message || 'Price comparison search failed' });
  }
});

// GET /api/price-finder/product/:id (Deep multi-retailer breakdown by product ID)
app.get('/api/price-finder/product/:id', (req, res) => {
  try {
    const product = priceFinderService.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found in Price Finder catalog' });
    }
    res.json(product);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/price-finder/product/:id:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch product price comparison' });
  }
});

// GET /api/price-finder/suggestions (Popular product comparison query chips)
app.get('/api/price-finder/suggestions', (req, res) => {
  res.json(priceFinderService.getSearchSuggestions());
});

// POST /api/price-finder/alert (Set a target price drop alert for a product)
app.post('/api/price-finder/alert', (req, res) => {
  try {
    const { productId, productTitle, targetPrice, email } = req.body;
    if (!productTitle || !targetPrice) {
      return res.status(400).json({ error: 'Product title and target price are required' });
    }
    const newAlert: DealAlert = {
      id: `alert-pf-${Date.now()}`,
      query: productTitle,
      type: 'price_drop',
      targetPriceMax: parseFloat(targetPrice),
      notifyEmail: Boolean(email),
      notifyPush: true,
      active: true,
      matchCount: 1,
      createdAt: new Date().toISOString()
    };
    db.dealAlerts.unshift(newAlert);
    res.json({ success: true, alert: newAlert });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/price-finder/alert:', err);
    res.status(500).json({ error: err.message || 'Failed to set price alert' });
  }
});

// POST /api/calculator/stack
app.post('/api/calculator/stack', (req, res) => {
  const {
    originalPrice = 100,
    storeSalePercent = 0,
    storeSaleDollar = 0,
    couponPercent = 0,
    couponDollar = 0,
    mfrCouponDollar = 0,
    cashbackPercent = 0,
    freeShipping = false,
    shippingCost = 7.99
  } = req.body;

  const orig = Math.max(0, parseFloat(originalPrice) || 0);
  
  // 1. Sale markdown
  let afterSale = orig;
  let saleDiscount = 0;
  if (storeSalePercent > 0) {
    saleDiscount += (orig * storeSalePercent) / 100;
  }
  if (storeSaleDollar > 0) {
    saleDiscount += storeSaleDollar;
  }
  afterSale = Math.max(0, orig - saleDiscount);

  // 2. Store Coupon
  let storeCouponDiscount = 0;
  if (couponPercent > 0) {
    storeCouponDiscount += (afterSale * couponPercent) / 100;
  }
  if (couponDollar > 0) {
    storeCouponDiscount += couponDollar;
  }
  let afterStoreCoupon = Math.max(0, afterSale - storeCouponDiscount);

  // 3. Manufacturer coupon
  const mfrDiscount = Math.min(afterStoreCoupon, Math.max(0, parseFloat(mfrCouponDollar) || 0));
  const actualCheckoutPrice = Math.max(0, afterStoreCoupon - mfrDiscount);

  // 4. Cashback
  const cashbackDiscount = (actualCheckoutPrice * (parseFloat(cashbackPercent) || 0)) / 100;

  // 5. Free shipping savings
  const shippingSavings = freeShipping ? (parseFloat(shippingCost) || 0) : 0;

  const estimatedEffectivePrice = Math.max(0, actualCheckoutPrice - cashbackDiscount);
  const totalSaved = orig - estimatedEffectivePrice + shippingSavings;
  const totalSavedPercentage = orig > 0 ? (totalSaved / orig) * 100 : 0;

  const breakdown: StackingBreakdown = {
    isStackable: true,
    originalPrice: orig,
    actualCheckoutPrice: Number(actualCheckoutPrice.toFixed(2)),
    estimatedEffectivePrice: Number(estimatedEffectivePrice.toFixed(2)),
    totalSaved: Number(totalSaved.toFixed(2)),
    totalSavedPercentage: Number(totalSavedPercentage.toFixed(1)),
    components: [
      {
        title: 'Store Markdown Sale',
        type: 'sale',
        discountAmount: Number(saleDiscount.toFixed(2)),
        permitted: true,
        confidence: 100
      },
      {
        title: 'Store Promo Code',
        type: 'store_coupon',
        discountAmount: Number(storeCouponDiscount.toFixed(2)),
        permitted: true,
        confidence: 98
      },
      {
        title: 'Manufacturer Coupon',
        type: 'mfr_coupon',
        discountAmount: Number(mfrDiscount.toFixed(2)),
        permitted: true,
        confidence: 95
      },
      {
        title: 'Cashback Rebate',
        type: 'cashback',
        discountAmount: Number(cashbackDiscount.toFixed(2)),
        permitted: true,
        confidence: 90
      }
    ]
  };

  res.json(breakdown);
});

// POST /api/ai/search-intent
app.post('/api/ai/search-intent', async (req, res) => {
  const { query, location } = req.body;
  // Search history is not stored: no query is recorded anywhere.
  try {
    const parsed = await translateSearchIntent(query, location);
    res.json(parsed);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/ai/search-intent:', err);
    res.status(500).json({ error: err.message || 'Intent translation failed' });
  }
});

// POST /api/ai/assistant
app.post('/api/ai/assistant', async (req, res) => {
  const { message, history } = req.body;
  try {
    const reply = await askDealAssistant(message, history);
    res.json({ reply });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/ai/assistant:', err);
    res.status(500).json({ error: err.message || 'Assistant response failed' });
  }
});

// POST /api/ai/receipt-scan
app.post('/api/ai/receipt-scan', async (req, res) => {
  const { imageBase64, receiptText, mimeType } = req.body;
  try {
    const result = await analyzeReceipt(imageBase64 || receiptText || '', mimeType);
    res.json(result);
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/ai/receipt-scan:', err);
    res.status(500).json({ error: err.message || 'Receipt analysis failed' });
  }
});

// POST /api/extension/match
app.post('/api/extension/match', (req, res) => {
  const { url = '', storeDomain = '' } = req.body;
  const matchedStore = db.stores.find(s => url.includes(s.domain) || storeDomain.includes(s.domain));
  
  if (!matchedStore) {
    return res.json({
      storeFound: false,
      deals: [],
      bestStack: null,
      message: 'No live coupons found for this site yet.'
    });
  }

  const storeDeals = db.getLiveDeals().filter(d => d.storeId === matchedStore.id);
  const bestCodeDeal = storeDeals.find(d => d.code);

  res.json({
    storeFound: true,
    store: matchedStore,
    dealCount: storeDeals.length,
    deals: storeDeals,
    recommendedCode: bestCodeDeal?.code || null,
    cashbackRate: matchedStore.cashbackRate || 0,
    message: `${storeDeals.length} live promotions for ${matchedStore.name} (verification status on each deal).`
  });
});

// User custom lists
app.get('/api/user/lists', (req, res) => {
  res.json(db.userLists);
});

app.post('/api/user/lists', (req, res) => {
  const { name, description, icon } = req.body;
  const newList: UserList = {
    id: `list-${Date.now()}`,
    name: name || 'My Custom List',
    description: description || '',
    icon: icon || 'Bookmark',
    dealIds: [],
    notes: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.userLists.push(newList);
  res.json(newList);
});

app.post('/api/user/lists/:id/add', (req, res) => {
  const { dealId, note } = req.body;
  const list = db.userLists.find(l => l.id === req.params.id);
  if (!list) return res.status(404).json({ error: 'List not found' });
  
  if (!list.dealIds.includes(dealId)) {
    list.dealIds.push(dealId);
  }
  if (note) {
    if (!list.notes) list.notes = {};
    list.notes[dealId] = note;
  }
  list.updatedAt = new Date().toISOString();
  res.json(list);
});

app.delete('/api/user/lists/:id/remove/:dealId', (req, res) => {
  const list = db.userLists.find(l => l.id === req.params.id);
  if (!list) return res.status(404).json({ error: 'List not found' });
  list.dealIds = list.dealIds.filter(id => id !== req.params.dealId);
  if (list.notes && list.notes[req.params.dealId]) {
    delete list.notes[req.params.dealId];
  }
  list.updatedAt = new Date().toISOString();
  res.json(list);
});

app.delete('/api/user/lists/:id', (req, res) => {
  db.userLists = db.userLists.filter(l => l.id !== req.params.id);
  res.json({ success: true });
});

// Saved / Favorites
app.get('/api/user/saved', (req, res) => {
  const savedDeals = db.getLiveDeals().filter(d => db.savedDealIds.has(d.id));
  res.json({
    savedDealIds: Array.from(db.savedDealIds),
    deals: savedDeals
  });
});

app.post('/api/user/saved/toggle', (req, res) => {
  const { dealId } = req.body;
  const isSaved = db.savedDealIds.has(dealId);
  if (isSaved) {
    db.savedDealIds.delete(dealId);
  } else {
    db.savedDealIds.add(dealId);
    db.savingsTracker.dealsSavedCount += 1;
  }
  res.json({ isSaved: !isSaved, savedCount: db.savedDealIds.size });
});

// -------------------------------------------------------------
// USER HIDDEN DEALS API
// -------------------------------------------------------------
app.get('/api/user/hidden-deals', (req, res) => {
  const list = Array.from(db.hiddenDeals.values());
  res.json({
    count: list.length,
    hiddenDeals: list
  });
});

app.post('/api/user/hidden-deals', (req, res) => {
  const { dealId, reason, dealTitle, storeName, storeLogo, price, originalPrice } = req.body;
  if (!dealId) {
    return res.status(400).json({ error: 'dealId is required' });
  }

  // Find deal details if not provided
  const existingDeal = db.deals.find(d => d.id === dealId);
  const hiddenItem = {
    dealId,
    dealTitle: dealTitle || existingDeal?.title || 'Unknown Deal',
    storeName: storeName || existingDeal?.storeName || 'Retailer',
    storeLogo: storeLogo || existingDeal?.storeLogo || '',
    price: price !== undefined ? price : (existingDeal?.estimatedFinalPrice ?? existingDeal?.currentPrice),
    originalPrice: originalPrice !== undefined ? originalPrice : existingDeal?.originalPrice,
    reason: reason || undefined,
    hiddenAt: new Date().toISOString()
  };

  db.hiddenDeals.set(dealId, hiddenItem);
  res.json({ success: true, hiddenItem, count: db.hiddenDeals.size });
});

app.delete('/api/user/hidden-deals/:dealId', (req, res) => {
  const { dealId } = req.params;
  const wasHidden = db.hiddenDeals.has(dealId);
  db.hiddenDeals.delete(dealId);
  res.json({ success: true, restored: wasHidden, count: db.hiddenDeals.size });
});

app.post('/api/user/hidden-deals/restore-all', (req, res) => {
  const count = db.hiddenDeals.size;
  db.hiddenDeals.clear();
  res.json({ success: true, countRestored: count });
});

// Product Watchlist
app.get('/api/user/watchlist', (req, res) => {
  res.json(db.watchlist);
});

app.post('/api/user/watchlist', (req, res) => {
  const { productName, targetPrice, currentBestPrice, bestStore, imageUrl, dealId } = req.body;
  const newItem: ProductWatchlistItem = {
    id: `watch-${Date.now()}`,
    productName: productName || 'Tracked Product',
    targetPrice: parseFloat(targetPrice) || 0,
    currentBestPrice: parseFloat(currentBestPrice) || 0,
    bestStore: bestStore || '',
    imageUrl,
    activeCouponsCount: 0,
    cashbackRate: 0,
    lowest12MonthPrice: 0, // insufficient data — no history on file
    lastChecked: '', // not checked yet; no manufactured freshness
    dealId
  };
  db.watchlist.unshift(newItem);
  res.json(newItem);
});

app.delete('/api/user/watchlist/:id', (req, res) => {
  db.watchlist = db.watchlist.filter(w => w.id !== req.params.id);
  res.json({ success: true });
});

// Deal Alerts
app.get('/api/user/alerts', (req, res) => {
  res.json(db.dealAlerts);
});

app.post('/api/user/alerts', (req, res) => {
  const { query, type = 'keyword_match', targetStore, minDiscountPercent, targetPriceMax, notifyEmail = true, notifyPush = true } = req.body;
  const newAlert: DealAlert = {
    id: `alert-${Date.now()}`,
    query: query || 'Custom Savings Alert',
    type,
    targetStore,
    minDiscountPercent: minDiscountPercent ? parseFloat(minDiscountPercent) : undefined,
    targetPriceMax: targetPriceMax ? parseFloat(targetPriceMax) : undefined,
    notifyEmail,
    notifyPush,
    active: true,
    matchCount: Math.floor(Math.random() * 5) + 1,
    createdAt: new Date().toISOString()
  };
  db.dealAlerts.unshift(newAlert);
  res.json(newAlert);
});

app.delete('/api/user/alerts/:id', (req, res) => {
  db.dealAlerts = db.dealAlerts.filter(a => a.id !== req.params.id);
  res.json({ success: true });
});

// Admin Metrics & Dashboard
app.get('/api/admin/metrics', async (req, res) => {
  try {
    const metrics = await metricsRepository.getMetrics();
    res.json({
      metrics,
      recentRuns: db.pipelineRunHistory
    });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/admin/metrics:', err);
    res.json({
      metrics: db.getMetrics(),
      recentRuns: db.pipelineRunHistory
    });
  }
});

app.get('/api/admin/reports', (req, res) => {
  res.json(db.reports);
});

app.post('/api/admin/reports/:id/resolve', (req, res) => {
  const report = db.reports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  report.status = req.body.status || 'resolved';
  res.json(report);
});

// Automated Deal & Coupon Feed Ingestion Trigger (Supported via POST and GET for Vercel Cron / Webhook)
const handlePipelineTrigger = async (req: express.Request, res: express.Response) => {
  try {
    const summary = await feedManager.runIngestion();
    res.json({
      success: true,
      message: 'Automated deals & coupons collection completed',
      summary
    });
  } catch (err: any) {
    console.error('[SNAGZ API ERROR] /api/admin/pipeline/trigger:', err);
    res.status(500).json({ error: err.message || 'Pipeline trigger failed' });
  }
};

app.post('/api/admin/pipeline/trigger', handlePipelineTrigger);
app.get('/api/admin/pipeline/trigger', handlePipelineTrigger);

// Status of automated background collection
app.get('/api/admin/pipeline/status', async (req, res) => {
  const dbStatus = await testConnection();
  res.json({
    status: 'active',
    schedulerIntervalMinutes: 30,
    lastRun: feedManager.getLastRunSummary(),
    database: dbStatus,
    inMemoryDealsCount: db.getLiveCounts().total,
    cvsDealCount: db.getLiveCounts().cvs,
    inMemoryCouponsCount: db.getLivePromoCodes().length
  });
});

app.post('/api/admin/deals/:id/moderate', (req, res) => {
  const { action, status, score } = req.body;
  const deal = db.deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });

  if (action === 'reject') {
    deal.verification.status = 'INVALID'; // dead: pulled from every serving path
  } else if (action === 'approve') {
    // Approval is evidence, not a freshness re-stamp: observed time and
    // scores stay as the data supports them.
    (deal as any).evidence = { ...((deal as any).evidence || {}), adminApprovedAt: new Date().toISOString() };
    if (deal.verification.status === 'UNVERIFIED') deal.verification.status = 'ACTIVE';
  }
  if (status && status !== 'VERIFIED_ACTIVE') deal.verification.status = status;
  void score; // scores are computed from prices/evidence, not set by hand

  res.json({ success: true, deal: sanitizeDeal(deal as any) });
});

// RetailerAPI product lookup (server-side; API key never reaches the browser)
app.get('/api/retailerapi/lookup', async (req, res) => {
  const identifier = String(req.query.identifier || '').trim();
  if (!/^[a-zA-Z0-9-]{4,40}$/.test(identifier)) {
    return res.status(400).json({ error: 'Provide a valid product identifier (UPC, GTIN, ASIN, or retailer item ID).' });
  }

  const apiKey = process.env.RETAILERAPI_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'RetailerAPI is not configured on the server.' });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let response: Response;
    try {
      response = await fetch(`https://api.retailerapi.com/v1/products/${encodeURIComponent(identifier)}?include_cross_retailer=true`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    const body = await response.json().catch(() => null);
    if (!response.ok) {
      console.error('[RetailerAPI] Lookup failed:', response.status);
      return res.status(response.status === 404 ? 404 : 502).json({
        error: response.status === 404 ? 'Product not found.' : 'RetailerAPI lookup failed.',
        providerStatus: response.status
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.json({ success: true, identifier, source: 'RetailerAPI', data: body });
  } catch (err: any) {
    console.error('[RetailerAPI] Lookup error:', err?.name || 'Error');
    return res.status(502).json({
      error: err?.name === 'AbortError' ? 'RetailerAPI request timed out.' : 'Unable to reach RetailerAPI.'
    });
  }
});


// -------------------------------------------------------------
// OUTBOUND CLICK BEACON (affiliate honesty / measurement)
// Lightweight, no PII: counts outbound clicks by deal + link kind so
// affiliate vs merchant traffic is measurable. Client hook:
// src/services/outboundClick.ts (trackOutboundClick /
// installOutboundClickBeacon) — UI slices wire it on outbound anchors.
// -------------------------------------------------------------
const outboundClickCounts = new Map<string, number>();
app.post('/api/outbound-click', (req, res) => {
  const { dealId, url, kind, isAffiliateLink } = req.body || {};
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || url.length > 2048) {
    return res.status(400).json({ error: 'Valid outbound url required' });
  }
  const key = `${String(dealId || 'unknown').slice(0, 120)}|${String(kind || 'merchant').slice(0, 32)}|${isAffiliateLink ? 'affiliate' : 'plain'}`;
  const count = (outboundClickCounts.get(key) || 0) + 1;
  outboundClickCounts.set(key, count);
  if (outboundClickCounts.size > 5000) outboundClickCounts.clear();
  res.status(202).json({ ok: true, count });
});
app.get('/api/admin/outbound-clicks', (req, res) => {
  res.json({ total: [...outboundClickCounts.values()].reduce((a, b) => a + b, 0),
    byDealKind: Object.fromEntries(outboundClickCounts) });
});

// Catch-all for unmatched API routes to ensure JSON 404 instead of falling through to SPA HTML
app.all('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.originalUrl || req.url,
    method: req.method
  });
});

// Global error handler ensuring all API errors return JSON and log stack traces for Vercel logs
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[SNAGZ API FATAL ERROR]', {
    method: req.method,
    url: req.originalUrl || req.url,
    message: err?.message,
    stack: err?.stack
  });
  if (res.headersSent) {
    return next(err);
  }
  res.status(err?.status || 500).json({ 
    error: err?.message || 'Internal Server Error',
    path: req.originalUrl || req.url
  });
});

export { app };
export default app;
