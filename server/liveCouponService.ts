import { GoogleGenAI } from '@google/genai';
import { Deal } from '../src/types';
import { krazyCouponLadyDeals } from './couponingSeedData';
import { sanitizeDeals, dealMoney, affiliateNetworkForUrl } from '../src/utils/dealHonesty';

let aiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Helper to delay for retries
const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

export interface LiveCouponSearchResult {
  deals: Deal[];
  sourceSummary: string;
  searchQuery: string;
  timestamp: string;
}

/**
 * Service to fetch real, live coupon matchups, moneymakers, and promo codes
 * using Google Search Grounding via Gemini. Models: gemini-3.8-flash with fallback to gemini-flash-latest.
 */
export class LiveCouponService {
  /**
   * Scour the live web for active deals from The Krazy Coupon Lady, Koupons.ai, Hip2Save, Target, CVS, etc.
   */
  async fetchLiveDeals(query: string = 'hottest coupon matchups and promo codes'): Promise<LiveCouponSearchResult> {
    const ai = getAi();
    if (!ai) {
      return {
        deals: [],
        sourceSummary: 'AI offline (not configured). No live scan ran; showing only live local deals elsewhere.',
        searchQuery: query,
        timestamp: new Date().toISOString()
      };
    }

    const prompt = `You are an expert coupon stacking intelligence engine modeled after The Krazy Coupon Lady (thekrazycouponlady.com) and Koupons.ai.
Search the live web right now for 4 to 6 REAL, active, current coupon matchups, moneymakers, freebies, or Amazon double-stack promo codes.
Query focus: "${query}"

Look for real deals from reputable coupon sites (The Krazy Coupon Lady, Koupons.ai, Hip2Save, Slickdeals) or direct retailer circulars (Target Circle, CVS ExtraCare, Walgreens, Walmart Ibotta, Dollar General, Amazon).

For EACH deal, provide accurate stacking details:
1. Store name (e.g. Target, CVS Pharmacy, Walgreens, Walmart, Amazon, Dollar General)
2. Product name with size/count (e.g. "Colgate Optic White Toothpaste 4.2 oz", "Tide Pods 42 ct", "CoverGirl Eye Enhancers 4-Kit")
3. Category (e.g. "Personal Care & Beauty", "Household & Laundry", "Baby & Diapers", "Groceries", "Amazon Promo Codes")
4. Regular / Shelf price (number)
5. Sale price (number)
6. Coupons to clip (title, type e.g. digital manufacturer or store coupon, dollar discount amount)
7. Out of pocket price at register (number)
8. Store rewards received (e.g. $4 ExtraBucks, $5 Target Gift Card, $3 Register Rewards)
9. Rebate apps if any (e.g. $2.00 Ibotta, $1.50 Fetch)
10. Final net cost (number). If 0 or negative, mark as Moneymaker!
11. Promo code if Amazon/online deal (string or null)
12. 3-4 numbered step-by-step instructions on how to do the deal (e.g. "Step 1: Clip $3 coupon in CVS app...", "Step 2: Buy 2...", "Step 3: Pay $X and get $Y ECB")
13. Direct store URL or source URL

Return ONLY valid JSON in this exact structure:
{
  "sourceSummary": "Real-time deals retrieved from The Krazy Coupon Lady, Koupons.ai, and retailer circulars",
  "deals": [
    {
      "storeName": "CVS Pharmacy",
      "storeDomain": "cvs.com",
      "productName": "Colgate Max Fresh Toothpaste (Buy 2)",
      "category": "Personal Care & Beauty",
      "regularPrice": 8.58,
      "salePrice": 7.98,
      "couponDescription": "$4.00/2 Colgate Digital Manufacturer Coupon in CVS App",
      "couponAmount": 4.00,
      "outOfPocketToday": 3.98,
      "rewardsEarnedName": "$4.00 ExtraBucks Rewards",
      "rewardsEarnedAmount": 4.00,
      "rebateAppName": "None",
      "rebateAmount": 0,
      "finalNetPrice": -0.02,
      "isMoneyMaker": true,
      "moneyMakerAmount": 0.02,
      "promoCode": null,
      "instructions": [
        "Clip the $4.00/2 Colgate coupon in the CVS ExtraCare app",
        "Buy 2 tubes of Colgate Max Fresh on sale for $3.99 each ($7.98 total)",
        "Scan ExtraCare card at register; coupon automatically applies. Pay $3.98 out of pocket",
        "Receive $4.00 ExtraBucks on your receipt for a $0.02 moneymaker!"
      ],
      "url": "https://www.cvs.com"
    }
  ]
}`;

    // Attempt with retries and fallback models
    const modelsToTry = ['gemini-3.8-flash', 'gemini-flash-latest'];
    let lastError: any = null;

    for (const model of modelsToTry) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              tools: [{ googleSearch: {} }],
              temperature: 0.2
            }
          });

          const rawText = response.text || '';
          // Extract JSON block
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed.deals && Array.isArray(parsed.deals) && parsed.deals.length > 0) {
              // AI-synthesized = unverified, 24h TTL from generation,
              // sanitized (pay/earn/net, null scores, affiliate truth).
              const mappedDeals = sanitizeDeals(parsed.deals.map((item: any, idx: number): Deal => mapAiDeal(item, idx))) as Deal[];
              return {
                deals: mappedDeals,
                sourceSummary: 'AI-suggested coupon stacks (unverified, 24h TTL) — confirm coupons/prices in the store app.',
                searchQuery: query,
                timestamp: new Date().toISOString()
              };
            }
          }
        } catch (err: any) {
          lastError = err;
          console.warn(`[LiveCouponService] Attempt ${attempt} on ${model} failed:`, err?.message || err);
          await sleep(1000);
        }
      }
    }

    console.warn('[LiveCouponService] AI scan failed; returning live-filtered seed only');
    return {
      deals: sanitizeDeals(krazyCouponLadyDeals as any[]) as Deal[],
      sourceSummary: 'AI offline — live scan failed. Showing only seed deals still within their real expiry/TTL (unverified).',
      searchQuery: query,
      timestamp: new Date().toISOString()
    };
  }
}

/** Honest Deal from an AI-suggested item: no fabricated scores/counts,
 * net computed pay-earn (never clamped, FREE only at $0 checkout). */
export function mapAiDeal(item: any, idx: number, now: Date = new Date()): Deal {
  const regPrice = Number(item.regularPrice) || Number(item.salePrice) || 0;
  const salePrice = Number(item.salePrice) || regPrice;
  const oop = Number.isFinite(Number(item.outOfPocketToday)) ? Number(item.outOfPocketToday) : salePrice;
  const earn = (Number(item.rewardsEarnedAmount) || 0) + (Number(item.rebateAmount) || 0);
  const net = Math.round((oop - earn) * 100) / 100;
  const url = item.url || (item.storeDomain ? `https://${item.storeDomain}` : '');
  const network = affiliateNetworkForUrl(url);
  const deal: any = {
    id: `live-ai-${now.getTime()}-${idx}`,
    title: item.productName || 'AI-suggested coupon deal',
    description: item.couponDescription || 'AI-suggested stack — unverified, confirm in store app.',
    storeId: getStoreIdFromName(item.storeName),
    storeName: item.storeName || 'Retailer',
    storeLogo: getStoreLogo(item.storeName),
    storeDomain: item.storeDomain || '',
    code: item.promoCode || undefined,
    dealType: net < 0 ? 'MONEY_MAKER' : item.promoCode ? 'COUPON_CODE' : 'COUPON_STACK',
    discountDisplay: '',
    category: item.category || 'General',
    targetUrl: url,
    directMerchantUrl: url,
    isAffiliateLink: !!network,
    affiliateNetwork: network || undefined,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'AI-suggested — unverified',
    freeClassification: oop === 0 ? '$0_FREE' : 'NOT_FREE',
    originalPrice: regPrice || undefined,
    currentPrice: salePrice,
    outOfPocketPrice: oop,
    estimatedFinalPrice: net,
    isMoneyMaker: net < 0,
    moneyMakerAmount: net < 0 ? Math.abs(net) : undefined,
    dealScore: null,
    dealScoreLabel: 'Insufficient data',
    dataConfidence: null,
    productName: item.productName,
    tags: ['AI-suggested', 'Unverified'],
    createdAt: now.toISOString(),
    observedAt: now.toISOString(),
    popularityCount: 0,
    howToGetSteps: item.instructions || [],
    savingsRecipe: {
      whatToBuy: item.productName || 'Deal items',
      quantityRequired: 1,
      regularUnitPrice: regPrice, regularTotalPrice: regPrice,
      saleUnitPrice: salePrice, saleTotalPrice: salePrice,
      coupons: item.couponAmount ? [{ title: item.couponDescription || 'Digital coupon', type: 'MANUFACTURER', discountAmount: Number(item.couponAmount) || 0, clipRequired: true, source: `${item.storeName || 'Store'} app` }] : [],
      totalCouponsDiscount: Number(item.couponAmount) || 0,
      outOfPocketToday: oop,
      rewardsEarned: item.rewardsEarnedAmount ? [{ name: item.rewardsEarnedName || 'Store rewards', type: 'EXTRABUCKS', amount: Number(item.rewardsEarnedAmount) || 0, timing: 'IMMEDIATE_AT_CHECKOUT', rollingAllowed: true }] : [],
      totalRewardsEarned: Number(item.rewardsEarnedAmount) || 0,
      cashbackRebates: item.rebateAmount ? [{ provider: item.rebateAppName || 'Rebate app', amount: Number(item.rebateAmount) || 0, type: 'REBATE', submissionRequirement: 'Scan receipt in app', verificationStatus: 'UNVERIFIED' }] : [],
      totalCashbackRebates: Number(item.rebateAmount) || 0,
      delayedValue: earn,
      effectiveNetCost: net,
      effectiveNetPerUnit: net,
      isMoneyMaker: net < 0,
      moneyMakerAmount: net < 0 ? Math.abs(net) : undefined,
      stepByStepInstructions: (item.instructions || []).map((ins: string, i: number) => ({ stepNumber: i + 1, instruction: ins })),
    },
    verification: {
      status: 'UNVERIFIED',
      lastChecked: now.toISOString(),
      lastSuccessful: now.toISOString(),
      observedAt: now.toISOString(),
      method: 'ai_synthesized_audit',
      source: 'AI search grounding (unverified)',
      confidenceScore: null,
      userConfirmations: 0,
      userFailureReports: 0,
    },
    expiration: {
      label: 'No expiry on file — AI-suggested, pulled after 24h without re-observation',
      isExpiringSoon: false,
      isExpired: false,
      expirationSource: 'unknown',
      expirationConfidence: null,
    },
  };
  deal.discountDisplay = dealMoney(deal).label;
  return deal as Deal;
}

function getStoreIdFromName(name: string = ''): string {
  const n = name.toLowerCase();
  if (n.includes('target')) return 'store-target';
  if (n.includes('cvs')) return 'store-cvs';
  if (n.includes('walgreens')) return 'store-walgreens';
  if (n.includes('walmart')) return 'store-walmart';
  if (n.includes('dollar general')) return 'store-dollargeneral';
  if (n.includes('amazon')) return 'store-amazon';
  if (n.includes('kroger')) return 'store-kroger';
  if (n.includes('home depot')) return 'store-homedepot';
  return 'store-target';
}

function getStoreLogo(name: string = ''): string {
  const n = name.toLowerCase();
  if (n.includes('target')) return 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80';
  if (n.includes('cvs')) return 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=120&h=120&q=80';
  if (n.includes('walgreens')) return 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=120&h=120&q=80';
  if (n.includes('walmart')) return 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80';
  if (n.includes('dollar general')) return 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?auto=format&fit=crop&w=120&h=120&q=80';
  if (n.includes('amazon')) return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80';
  return 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80';
}

function getPlaceholderImageForCategory(cat: string = ''): string {
  const c = cat.toLowerCase();
  if (c.includes('baby') || c.includes('diaper')) {
    return 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=500&q=80';
  }
  if (c.includes('laundry') || c.includes('detergent') || c.includes('clean') || c.includes('tide')) {
    return 'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=500&q=80';
  }
  if (c.includes('beauty') || c.includes('cosmetic') || c.includes('toothpaste') || c.includes('oral') || c.includes('care')) {
    return 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=500&q=80';
  }
  if (c.includes('food') || c.includes('snack') || c.includes('grocery') || c.includes('coffee')) {
    return 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80';
  }
  return 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=500&q=80';
}

export const liveCouponService = new LiveCouponService();
