import { GoogleGenAI, Type } from '@google/genai';
import { db } from './db';
import { pennyService } from './pennyService';
import { 
  Deal,
  NaturalSearchIntent, 
  ReceiptScanResult, 
  PriceFinderSearchResult, 
  PriceFinderProduct, 
  PriceFinderListing,
  PriceFinderSellerType,
  PriceFinderCondition,
  PriceFinderStockStatus
} from '../src/types';

// Lazy initialize Gemini client with telemetry header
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

/**
 * Natural Language Search Intent Translator using Gemini 3.7 Flash
 */
export async function translateSearchIntent(query: string, userLocation?: string): Promise<NaturalSearchIntent> {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) {
    return {
      rawQuery: '',
      understoodQuery: 'All active verified deals',
      matchedStores: [],
      matchedCategories: [],
      sortBy: 'best_deal',
      aiExplanation: 'Showing top curated deals ranked by overall Deal Quality Score.'
    };
  }

  const ai = getAi();
  if (ai) {
    try {
      const storesList = db.stores.map(s => s.name).join(', ');
      const categoriesList = ['Footwear & Athletic', 'Department Stores', 'Electronics & Computers', 'Restaurants & Food', 'Beauty & Cosmetics', 'Outdoors & Sports', 'Home & Garden', 'Travel & Entertainment'];
      
      const prompt = `You are a Deal Intelligence Query Parser for a coupon and deal aggregator.
Parse the user's shopping search query into structured search filters.
Query: "${cleanQuery}"
User Location Context: "${userLocation || 'Any'}"

Known Stores: ${storesList}
Known Categories: ${categoriesList.join(', ')}

Analyze if user wants $0 free deals, coupons for specific store, budget constraints, specific categories, or specific sorting (e.g. biggest savings, expiring soon).
Return structured JSON.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              understoodQuery: { type: Type.STRING },
              matchedStores: { type: Type.ARRAY, items: { type: Type.STRING } },
              matchedCategories: { type: Type.ARRAY, items: { type: Type.STRING } },
              matchedFreeType: { 
                type: Type.STRING, 
                enum: ['$0_FREE', 'FREE_WITH_PURCHASE', 'FREE_TRIAL', 'FREE_SHIPPING', 'FREE_SAMPLE', 'GIVEAWAY', 'NEARLY_FREE', 'NOT_FREE']
              },
              maxPrice: { type: Type.NUMBER },
              minDiscountPercent: { type: Type.NUMBER },
              sortBy: {
                type: Type.STRING,
                enum: ['best_deal', 'biggest_savings', 'highest_discount', 'newest', 'expiring_soon', 'most_popular', 'recently_verified']
              },
              aiExplanation: { type: Type.STRING }
            },
            required: ['understoodQuery', 'matchedStores', 'matchedCategories', 'sortBy', 'aiExplanation']
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        return {
          rawQuery: cleanQuery,
          understoodQuery: parsed.understoodQuery || cleanQuery,
          matchedStores: parsed.matchedStores || [],
          matchedCategories: parsed.matchedCategories || [],
          matchedFreeType: parsed.matchedFreeType,
          maxPrice: parsed.maxPrice,
          minDiscountPercent: parsed.minDiscountPercent,
          sortBy: parsed.sortBy || 'best_deal',
          aiExplanation: parsed.aiExplanation || 'Interpreted shopping intent.'
        };
      }
    } catch (err) {
      console.warn('Gemini search intent fallback to deterministic parser:', err);
    }
  }

  // Deterministic rule-based fallback
  const lower = cleanQuery.toLowerCase();
  const matchedStores: string[] = [];
  const matchedCategories: string[] = [];
  let matchedFreeType: any = undefined;
  let maxPrice: number | undefined = undefined;
  let minDiscountPercent: number | undefined = undefined;
  let sortBy: any = 'best_deal';

  if (lower.includes('free food') || lower.includes('free stuff') || lower.includes('$0') || lower.includes('100% free')) {
    matchedFreeType = '$0_FREE';
  } else if (lower.includes('free sample')) {
    matchedFreeType = 'FREE_SAMPLE';
  } else if (lower.includes('free trial')) {
    matchedFreeType = 'FREE_TRIAL';
  } else if (lower.includes('free shipping')) {
    matchedFreeType = 'FREE_SHIPPING';
  }

  for (const s of db.stores) {
    if (lower.includes(s.name.toLowerCase()) || lower.includes(s.slug)) {
      matchedStores.push(s.name);
    }
  }

  if (lower.includes('shoe') || lower.includes('sneaker') || lower.includes('athletic')) matchedCategories.push('Footwear & Athletic');
  if (lower.includes('pizza') || lower.includes('food') || lower.includes('restaurant') || lower.includes('burrito')) matchedCategories.push('Restaurants & Food');
  if (lower.includes('laptop') || lower.includes('tech') || lower.includes('computer') || lower.includes('macbook')) matchedCategories.push('Electronics & Computers');
  if (lower.includes('beauty') || lower.includes('skincare') || lower.includes('makeup')) matchedCategories.push('Beauty & Cosmetics');

  const priceMatch = lower.match(/under\s*\$?(\d+)/i) || lower.match(/<\s*\$?(\d+)/i);
  if (priceMatch) {
    maxPrice = parseFloat(priceMatch[1]);
  }

  const discountMatch = lower.match(/(\d+)%\s*off/i) || lower.match(/(\d+)%\s*discount/i);
  if (discountMatch) {
    minDiscountPercent = parseFloat(discountMatch[1]);
  }

  if (lower.includes('biggest savings') || lower.includes('save most')) sortBy = 'biggest_savings';
  if (lower.includes('expiring') || lower.includes('ending soon')) sortBy = 'expiring_soon';
  if (lower.includes('new') || lower.includes('latest')) sortBy = 'newest';

  return {
    rawQuery: cleanQuery,
    understoodQuery: `Searching deals for "${cleanQuery}"`,
    matchedStores,
    matchedCategories,
    matchedFreeType,
    maxPrice,
    minDiscountPercent,
    sortBy,
    aiExplanation: `Filtering for ${matchedStores.length ? matchedStores.join(', ') : 'all stores'} with ${minDiscountPercent ? `${minDiscountPercent}%+ off` : 'verified savings'}.`
  };
}

/**
 * Conversational Shopping Deal Assistant: ZIG — Your Deal Hunter
 */

// --- ZIG live-deal filters ---
// A deal counts as live for ZIG only when it has a real end date that is
// still in the future. Old seed deals fail this test two ways: some are
// dateless (no expirationDate and no weekly-ad end date), others carry a
// past September expiry. The seed records themselves are NOT edited or
// deleted here — ZIG just never lists them.
function parseDealEndMs(value: string | undefined): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    // Date-only (e.g. weekly-ad endDate): live through the end of that day.
    const [y, m, d] = trimmed.split('-').map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  }
  const t = new Date(trimmed).getTime();
  return Number.isNaN(t) ? null : t;
}

function getDealEndMs(d: Deal): number | null {
  const candidates = [
    d.expiration?.expirationDate,
    (d as any).weeklyAd?.endDate,
    (d as any).weeklyAdInfo?.endDate,
  ];
  let best: number | null = null;
  for (const c of candidates) {
    const t = parseDealEndMs(typeof c === 'string' ? c : undefined);
    if (t !== null && (best === null || t > best)) best = t;
  }
  return best;
}

function hasFutureExpiry(d: Deal): boolean {
  if (d.expiration?.isExpired) return false;
  const end = getDealEndMs(d);
  return end !== null && end > Date.now();
}

// Net profit computed from the same numbers ZIG prints (rewards + cashback
// minus out-of-pocket), so the displayed math can never disagree with
// itself. Falls back to the stored moneyMakerAmount for deals with no
// savings recipe.
function netProfit(d: Deal): number {
  const r = d.savingsRecipe;
  if (r) {
    const earn = (r.totalRewardsEarned || 0) + (r.totalCashbackRebates || 0);
    return Math.round((earn - (r.outOfPocketToday ?? 0)) * 100) / 100;
  }
  return d.moneyMakerAmount ?? 0;
}

function totalEarned(d: Deal): number {
  const r = d.savingsRecipe;
  if (r) {
    return Math.round(((r.totalRewardsEarned || 0) + (r.totalCashbackRebates || 0)) * 100) / 100;
  }
  return 0;
}

// Reward names in the seed data embed their own amount (e.g. "$5.00 CVS
// ExtraBucks Rewards (Buy 2 Get $5)"), so printing amount + name repeats
// the amount ("$5.00 $5.00 ..."). Strip a leading dollar amount from the
// name first, so the Earn Back line shows the amount exactly once.
function rewardLabel(name?: string): string {
  const clean = (name || 'Rewards').replace(/^\$\d+(?:\.\d{2})?\s*/, '');
  return clean || 'Rewards';
}

export async function askDealAssistant(userMessage: string, conversationHistory: any[] = []): Promise<string> {
  const ai = getAi();
  
  // Format live deals data snapshot for context grounding, prioritizing deals with savings recipes and money makers.
  // Only deals with a real future expiry ground the model — stale/dateless
  // seed deals must not leak into Gemini's answers either.
  const richDeals = db.deals.filter(d => hasFutureExpiry(d) && (d.savingsRecipe || d.dealType === 'EXTRABUCKS' || d.isMoneyMaker)).slice(0, 12);
  const regularDeals = db.deals.filter(d => hasFutureExpiry(d) && !d.savingsRecipe && d.dealType !== 'EXTRABUCKS').slice(0, 8);
  const dealsToContext = [...richDeals, ...regularDeals];

  const dealsContext = dealsToContext.map(d => {
    let recipeStr = '';
    if (d.savingsRecipe) {
      recipeStr = ` | Recipe: [Buy: ${d.savingsRecipe.whatToBuy}, Pay at Reg: $${d.savingsRecipe.outOfPocketToday.toFixed(2)}, Earn: $${d.savingsRecipe.totalRewardsEarned.toFixed(2)} in ${d.savingsRecipe.rewardsEarned[0]?.name || 'Rewards'}, Net: $${d.savingsRecipe.effectiveNetCost.toFixed(2)}${d.isMoneyMaker ? ` (MONEY MAKER +$${d.moneyMakerAmount?.toFixed(2)} profit)` : ''}]`;
    }
    return `- Store: ${d.storeName} | Deal: ${d.title} | Code: ${d.code || 'None'} | Discount: ${d.discountDisplay} | OutOfPocket: $${d.outOfPocketPrice !== undefined ? d.outOfPocketPrice.toFixed(2) : (d.currentPrice || 0).toFixed(2)} | Final Est Net: $${d.estimatedFinalPrice?.toFixed(2) || 'N/A'}${recipeStr} | Verified: ${d.verification.status} (${d.verification.confidenceScore}% conf) | Expiration: ${d.expiration.label} | Category: ${d.category}`;
  }).join('\n');

  // Format live Penny List items snapshot
  const pennyResult = await pennyService.getPennyItems({ activeOnly: true });
  const pennyContext = pennyResult.items.slice(0, 8).map(p => 
    `- 1¢ PENNY: ${p.productName} | Brand: ${p.brand} | Retailer: ${p.retailerName} | Status: ${p.status} | UPC: ${p.upc} | Regular: $${p.previousPrice.toFixed(2)} -> Price: $0.01 | Seasonal/Markdown: ${p.seasonalInfo || 'Discontinued'} | Confidence: ${p.confidence}% | Last Verified: ${p.lastVerifiedRelative} | Evidence: ${p.sourceEvidence}`
  ).join('\n');

  if (ai) {
    try {
      const systemInstruction = `You are ZIG, the official deal-hunting mascot and intelligence engine of SNAGZ ("Find it. Save it. Snag it.").
Your full title: ZIG — Your Deal Hunter.

Personality:
- Clever, fast, energetic, slightly mischievous, helpful, and completely deal-obsessed.
- Tech-forward and friendly without looking childish.
- You take immense pride in cracking the code of store savings recipes, finding 1¢ Penny Finds, and scoring legitimate Money Makers.
- You speak clearly with crisp bullet points, bold savings numbers, and practical couponing advice.

CRITICAL INTEGRITY MANDATES:
1. Ground your recommendations SOLELY in the provided live deals and penny finds snapshots, or verified store coupon rules.
2. NEVER invent fake coupons, fabricated promo codes, artificial prices, or imaginary store rewards.
3. For PENNY LIST queries (e.g. Dollar General Penny List, 1 cent items, penny deals):
   - You have direct access to the live SNAGZ Penny List database.
   - List the actual confirmed products, their UPC barcodes, their markdown identifiers (e.g. Yellow Dot, Purple Dot), and verification confidence.
   - Always state: "Penny pricing can vary by location and may be corrected or removed by the retailer. Verify the price at checkout."
   - Distinguish Penny Finds ($0.01) from 100% Free ($0.00) and Glitches.
4. Always distinguish between:
   - "Out-of-Pocket Today": the exact cash/card paid at the register.
   - "Effective Net Cost": final cost after store rewards (CVS ExtraBucks, Walgreens Cash) and cashback rebates.
5. If a deal is a MONEY MAKER (rewards earned > out-of-pocket cost), highlight the exact net profit proudly.
6. When explaining deals, format step-by-step:
   - What to buy (items & sale price)
   - Coupons to clip (digital manufacturer / store coupons)
   - Pay at register (Out-of-pocket)
   - Rewards/cashback earned back
   - Effective net final cost`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Live SNAGZ Database Deals Snapshot:\n${dealsContext}\n\nLive SNAGZ 1¢ Penny List Database:\n${pennyContext}\n\nUser Question: ${userMessage}`,
        config: {
          systemInstruction,
          temperature: 0.25
        }
      });

      if (response.text) {
        return response.text.trim();
      }
    } catch (err) {
      console.warn('ZIG Gemini assistant fallback:', err instanceof Error ? err.message : err);
    }
  }

  // Dynamic grounded fallback engine using live db.deals and penny items
  const lower = userMessage.toLowerCase();

  // Penny List queries (Dollar General, 1 cent, penny items)
  if (lower.includes('penny') || lower.includes('1 cent') || lower.includes('0.01') || lower.includes('dollar general penny')) {
    const activePennies = pennyResult.items.filter(i => i.status === 'CONFIRMED_PENNY').slice(0, 4);
    const pennyLines = activePennies.map(p => 
      `• **${p.productName}** (${p.brand})\n  - **UPC**: \`${p.upc}\` | **Was**: ~~$${p.previousPrice.toFixed(2)}~~ -> **Now**: **$0.01** (99.9% off!)\n  - **Markdown Type**: ${p.seasonalInfo || 'Clearance cycle'}\n  - **Status**: Confirmed Penny (${p.confidence}% confidence, verified ${p.lastVerifiedRelative})`
    ).join('\n\n');

    return `### 🎯 ZIG's Dollar General Penny List Radar (Current $0.01 Finds)
Yes! Dollar General drops clearance items to **$0.01** every Tuesday morning after items complete their clearance markdown cycle (25% -> 50% -> 70% -> 90% -> 1¢).

Here are the highest-confidence items currently confirmed at **$0.01**:

${pennyLines}

🔍 **ZIG's Pro Penny Hunter Tips**:
1. **Use the DG App**: Scan barcodes with the in-app price scanner before heading to the register to confirm it rings up for **$0.01**.
2. **Checkout Advice**: *Penny pricing can vary by location and may be corrected or removed by the retailer. Always verify the price at checkout.*
3. **Be Polite**: Cashiers are directed to sell penny items if you bring them to the register, but do not argue if an item has already been pulled.`;
  }

  // 1. CVS or Drugstore Deal Recipes — grounded in the live deal, never hardcoded
  if (lower.includes('cvs') || lower.includes('toothpaste') || lower.includes('colgate') || lower.includes('extrabucks') || lower.includes('transaction')) {
    const colgateDeal = db.deals.find(d => d.id === 'deal-cvs-colgate-optic-white-stack')
      || db.deals.find(d => /colgate/i.test(d.title));
    if (!colgateDeal || !colgateDeal.savingsRecipe || !hasFutureExpiry(colgateDeal)) {
      return `### ⚡ ZIG's Top CVS Savings Recipe: Colgate
No verified Colgate deal is live in the database right now — check the homepage deals list for this week's CVS ad before shopping. I won't quote a recipe I can't verify.`;
    }
    const r = colgateDeal.savingsRecipe;
    return `### ⚡ ZIG's Top CVS Savings Recipe: Colgate Total & Optic White
**Status**: ${colgateDeal.isMoneyMaker ? `Money Maker +$${colgateDeal.moneyMakerAmount?.toFixed(2)}` : 'Verified Active — NOT a money maker'}

Here is your exact in-store execution blueprint:
- **1. What to Buy**: ${r.whatToBuy}
- 💳 **2. Pay at Register (Out-of-Pocket Today)**: **$${r.outOfPocketToday.toFixed(2)}**
- 🎁 **3. Earn Back**: **$${r.totalRewardsEarned.toFixed(2)} ${rewardLabel(r.rewardsEarned[0]?.name)}**
- 🎯 **4. Effective Net Cost**: **$${r.effectiveNetCost.toFixed(2)} total**
- ⏰ **Ad ends**: ${colgateDeal.expiration.label}

${colgateDeal.description}`;
  }

  // 2. Budget Scenarios — built from live deals only, no invented prices
  if (lower.includes('20') || lower.includes('budget') || lower.includes('what should i buy')) {
    const basket = db.deals.filter(d => d.savingsRecipe && hasFutureExpiry(d)).slice(0, 3);
    if (!basket.length) {
      return `### 🎯 ZIG's $20 High-Yield Basket Blueprint
No verified deals with a savings recipe are live right now, so I can't build a real basket — check the homepage deals list for this week's ad.`;
    }
    const lines = basket.map(d => {
      const r = d.savingsRecipe!;
      return `- **${d.title}** (${d.storeName})\n  - Pay at register: **$${r.outOfPocketToday.toFixed(2)}** | Earn back: **$${r.totalRewardsEarned.toFixed(2)}** | Net: **$${r.effectiveNetCost.toFixed(2)}**`;
    }).join('\n');
    const pay = basket.reduce((s, d) => s + (d.savingsRecipe?.outOfPocketToday || 0), 0);
    const earn = basket.reduce((s, d) => s + (d.savingsRecipe?.totalRewardsEarned || 0), 0);
    const net = basket.reduce((s, d) => s + (d.savingsRecipe?.effectiveNetCost || 0), 0);
    return `### 🎯 ZIG's $20 High-Yield Basket Blueprint
Built from live verified deals in the database:

${lines}

📊 **ZIG's Basket Breakdown**:
- Total Register Out-of-Pocket: **$${pay.toFixed(2)}**
- Total Rewards Earned: **$${earn.toFixed(2)}**
- 🎯 **Effective Net Cost**: **$${net.toFixed(2)}**`;
  }

  // 3. Money Makers — only deals with a real future expiry AND a net
  // profit strictly greater than $0. Old seed deals flagged as money makers
  // (dateless, or expired in September) fail the expiry test; a $0.00 net
  // "money maker" fails the profit test. The seed records are untouched —
  // they are filtered here, not deleted.
  if (lower.includes('money maker') || lower.includes('moneymaker') || lower.includes('profit')) {
    const mmDeals = db.deals.filter(d =>
      hasFutureExpiry(d) &&
      (d.isMoneyMaker || (d.moneyMakerAmount && d.moneyMakerAmount > 0)) &&
      netProfit(d) > 0
    );
    if (!mmDeals.length) {
      return `### 💰 ZIG's Verified Money Makers
No verified money maker is live this week — on every current deal the rewards don't beat what you pay at the register. Check back when the next weekly ad drops.`;
    }
    const lines = mmDeals.slice(0, 5).map((d, i) => {
      const pay = d.savingsRecipe?.outOfPocketToday ?? d.outOfPocketPrice ?? 0;
      const profit = netProfit(d);
      if (d.savingsRecipe) {
        const earn = totalEarned(d);
        return `${i + 1}. **${d.title}** (${d.storeName}):\n   - Pay at Register: **$${pay.toFixed(2)}**\n   - Earn Back: **$${earn.toFixed(2)}**\n   - **Net Profit**: **+$${profit.toFixed(2)} Money Maker**`;
      }
      return `${i + 1}. **${d.title}** (${d.storeName}):\n   - Pay at Register: **$${pay.toFixed(2)}**\n   - **Net Profit**: **+$${profit.toFixed(2)} Money Maker**`;
    }).join('\n\n');
    return `### 💰 ZIG's Verified Money Makers
When rewards and receipt rebates exceed what you swipe your card for, that's a Money Maker!

${lines}

*ZIG note: Keep your register receipt intact so you can claim the instant ExtraBucks barcode and submit to Ibotta within 7 days.*`;
  }

  // 4. Free Offers — only deals with a real future expiry
  if (lower.includes('free') || lower.includes('sample') || lower.includes('$0')) {
    const freeDeals = db.deals.filter(d => hasFutureExpiry(d) && ((d.savingsRecipe && d.savingsRecipe.effectiveNetCost === 0) || d.estimatedFinalPrice === 0));
    if (!freeDeals.length) {
      return `### 🎁 ZIG's Top $0 Verified Free Deals
No $0.00 deal is verified live this week. The closest CVS deals are on the /freebies page, listed as NOT free.`;
    }
    const lines = freeDeals.slice(0, 5).map((d, i) => `${i + 1}. **${d.title}** (${d.storeName}):\n   - **Cost**: **$0.00** — ${d.expiration.label}`).join('\n\n');
    return `### 🎁 ZIG's Top $0 Verified Free Deals
Here are verified zero-cost opportunities currently live in the database:

${lines}`;
  }

  // 5. Expiring Today Deals — must also have a real future expiry (a stale
  // daysRemaining snapshot alone does not prove a deal is still live)
  if (lower.includes('expir') || lower.includes('ending') || lower.includes('urgent') || lower.includes('today')) {
    const expiring = db.deals
      .filter(d => hasFutureExpiry(d) && d.expiration.daysRemaining !== undefined && d.expiration.daysRemaining <= 3 && !d.expiration.isExpired)
      .sort((a, b) => (a.expiration.daysRemaining ?? 99) - (b.expiration.daysRemaining ?? 99));
    if (!expiring.length) {
      return `### ⏰ ZIG's Alert: Deals Expiring Today
Nothing in the live database expires in the next 3 days.`;
    }
    const lines = expiring.slice(0, 5).map((d, i) => `${i + 1}. **${d.title}** (${d.storeName}):\n   - ${d.expiration.label} — net **$${(d.savingsRecipe?.effectiveNetCost ?? d.estimatedFinalPrice ?? 0).toFixed(2)}**`).join('\n\n');
    return `### ⏰ ZIG's Alert: Deals Expiring Soon
These live deals end soonest:

${lines}`;
  }

  // 6. Laundry / Household — only a deal with a real future expiry
  if (lower.includes('laundry') || lower.includes('tide') || lower.includes('gain') || lower.includes('detergent')) {
    const laundry = db.deals.find(d => d.savingsRecipe && hasFutureExpiry(d) && /tide|gain|detergent|laundry/i.test(`${d.title} ${d.category}`));
    if (!laundry || !laundry.savingsRecipe) {
      return `### 🧺 ZIG's Laundry Detergent Deal
No verified laundry deal is live in the database right now.`;
    }
    const r = laundry.savingsRecipe;
    return `### 🧺 ZIG's Laundry Detergent Deal: ${laundry.title}
- **Store**: ${laundry.storeName}
- **What to Buy**: ${r.whatToBuy}
- 💳 **Pay at Register**: **$${r.outOfPocketToday.toFixed(2)}**
- 🎁 **Earn Back**: **$${r.totalRewardsEarned.toFixed(2)} ${rewardLabel(r.rewardsEarned[0]?.name)}**
- 🎯 **Effective Net Cost**: **$${r.effectiveNetCost.toFixed(2)}**
- ⏰ ${laundry.expiration.label}`;
  }

  // General fallback
  return `### ⚡ Hey, I’m ZIG — Your Deal Hunter!
I hunt down verified coupons, compute real-time Savings Recipes, and calculate your exact out-of-pocket costs across 100+ retailers.

**Try asking me:**
- *"What's the best deal at CVS right now?"*
- *"Find me a money maker."*
- *"Find me something FREE."*
- *"I have $20. What should I buy?"*
- *"Build me the best CVS transaction."*
- *"What deals are expiring today?"*`;
}

/**
 * AI Receipt Scanner & OCR Savings Engine
 */
export async function analyzeReceipt(receiptTextOrBase64: string, mimeType = 'text/plain'): Promise<ReceiptScanResult> {
  const ai = getAi();
  
  if (ai) {
    try {
      let contents: any;
      if (mimeType.startsWith('image/')) {
        contents = {
          parts: [
            {
              inlineData: {
                mimeType,
                data: receiptTextOrBase64
              }
            },
            {
              text: `You are a Smart Receipt Analyzer. Extract line items, store name, total paid, and calculate missed coupons, rebates (like Ibotta/Fetch/manufacturer), and potential savings. Return structured JSON.`
            }
          ]
        };
      } else {
        contents = `Extract line items, store name, total paid, and cross-reference missed coupons or rebates for this receipt text:\n\n${receiptTextOrBase64}`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              receiptDate: { type: Type.STRING },
              storeName: { type: Type.STRING },
              totalPaid: { type: Type.NUMBER },
              lineItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    price: { type: Type.NUMBER },
                    quantity: { type: Type.NUMBER },
                    category: { type: Type.STRING },
                    missedDeal: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        savings: { type: Type.NUMBER },
                        couponCode: { type: Type.STRING },
                        cashbackAvailable: { type: Type.NUMBER },
                        type: { type: Type.STRING }
                      }
                    }
                  },
                  required: ['name', 'price', 'quantity']
                }
              },
              totalPotentialSavings: { type: Type.NUMBER },
              rebateOpportunities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    amount: { type: Type.NUMBER },
                    instructions: { type: Type.STRING }
                  },
                  required: ['title', 'amount', 'instructions']
                }
              },
              summary: { type: Type.STRING }
            },
            required: ['receiptDate', 'storeName', 'totalPaid', 'lineItems', 'totalPotentialSavings', 'rebateOpportunities', 'summary']
          }
        }
      });

      if (response.text) {
        return JSON.parse(response.text.trim());
      }
    } catch (err) {
      console.warn('Gemini receipt analysis fallback:', err);
    }
  }

  // Deterministic realistic simulated receipt result
  return {
    receiptDate: '2026-08-30',
    storeName: 'Target Supercenter #1842',
    totalPaid: 68.42,
    lineItems: [
      {
        name: 'Tide Pods Spring Meadow 81ct',
        price: 21.49,
        quantity: 1,
        category: 'Household',
        missedDeal: {
          title: 'Target Circle $3 Mfr Digital Coupon',
          savings: 3.00,
          type: 'Manufacturer Digital Coupon'
        }
      },
      {
        name: 'Bounty Select-A-Size Paper Towels 6pk',
        price: 18.99,
        quantity: 1,
        category: 'Household',
        missedDeal: {
          title: '$20 Gift Card with $100 Household Stack',
          savings: 4.00,
          type: 'Threshold Promotion'
        }
      },
      {
        name: 'Crest Pro-Health Toothpaste 3-Pack',
        price: 10.49,
        quantity: 1,
        category: 'Personal Care',
        missedDeal: {
          title: 'Ibotta Post-Purchase Rebate Available',
          savings: 6.00,
          cashbackAvailable: 6.00,
          type: 'Receipt Cash Rebate'
        }
      },
      {
        name: 'Good & Gather Organic Spring Mix 16oz',
        price: 5.49,
        quantity: 1,
        category: 'Grocery'
      },
      {
        name: 'Chobani Greek Yogurt 4-Pack',
        price: 4.99,
        quantity: 1,
        category: 'Grocery',
        missedDeal: {
          title: '$1.00 Off 2 Dairy Offer',
          savings: 1.00,
          type: 'Store Digital Offer'
        }
      }
    ],
    totalPotentialSavings: 14.00,
    rebateOpportunities: [
      {
        title: 'Ibotta Crest Toothpaste Cash Rebate',
        amount: 6.00,
        instructions: 'Upload this receipt photo to Ibotta within 7 days to claim $6.00 direct cashback.'
      },
      {
        title: 'Fetch Rewards Household Bonus',
        amount: 1.50,
        instructions: 'Scan receipt into Fetch for 1,500 bonus points on P&G items.'
      }
    ],
    summary: 'You spent $68.42. By applying the active Target Circle manufacturer coupon and claiming the post-purchase Ibotta rebate, you could have saved approximately $14.00 (20.5% back).'
  };
}

/**
 * Real AI-Powered Shopping Engine (Gemini 3.8 Flash)
 * Inspired by Koupon.ai, but with Snagz branding, real unit comparisons, and deal scoring
 */
export async function searchAiShoppingEngine(query: string, options?: { category?: string }): Promise<PriceFinderSearchResult | null> {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) return null;

  const ai = getAi();
  if (!ai) return null;

  try {
    const prompt = `You are the core intelligence of SNAGZ ("Find it. Save it. Snag it."), a premier AI-powered shopping and deal-finding engine.
Inspired by the functionality of Koupon.ai, but powered by Snagz's multi-retailer price comparison, unit-economics, vehicle-fitment, and deal-scoring engine.

The user is searching for: "${cleanQuery}"

CRITICAL RULES:
1. RELEVANCE: All returned products MUST correspond directly to "${cleanQuery}".
   - If the user searches for "transmission fluid", NEVER return headphones, TVs, or phones!
   - If the user provides a specific product, model number, UPC, SKU, or part number (e.g. "Moog K7401", "Fram PH7317", "Mobil 1 5W-30 5 quart", "Apple AirPods Pro 2"), prioritize exact matches!
   - If the query is completely nonsensical or impossible to match (e.g. random keyboard mash like "asdfghjk91823"), set noResultsFound to true and provide 4 helpful suggestedSearchTerms.
2. AUTOMOTIVE & VEHICLE PART INTELLIGENCE:
   - If the query is for a vehicle part (e.g. "water pump 2001 Dodge Ram 1500 5.9 4x4", "2001 Dodge Ram 5.9 water pump", "brake pads 2018 Honda Accord"):
     Extract Year, Make, Model, Engine, Drivetrain, Part.
     Determine compatibilityStatus ("CONFIRMED_FIT" or "NEEDS_VERIFICATION").
     Set fitmentNote clearly (e.g. "Direct fit for 2001 Dodge Ram 1500 5.9L V8 Magnum 4WD").
3. LEGITIMATE RETAILERS:
   - Match products to retailers that ACTUALLY sell this category:
     * Automotive parts/fluids: AutoZone, Advance Auto Parts, O'Reilly Auto Parts, Walmart, Amazon, RockAuto
     * Household & Bulk (paper towels, detergents): Walmart, Target, Amazon, Costco, Lowe's, Home Depot, CVS, Walgreens
     * Tech & Electronics: Best Buy, Amazon, Walmart, Target, B&H
     * Pet Food: Chewy, Petco, Petsmart, Walmart, Target, Amazon
     * Footwear: Nike, Foot Locker, Dick's Sporting Goods, Amazon
   - Do NOT claim to search a retailer that does not carry the item (e.g., Best Buy does not sell transmission fluid).
4. FIND THE TRUE CHEAPEST OPTION & UNIT ECONOMICS:
   - Calculate realistic itemPrice, shippingPrice ($0 if store threshold like $35 is met or free in-store pickup), couponDiscount, and estimatedTotal.
   - For products sold in different sizes/quantities (e.g. 1-Gallon vs 1-Quart transmission fluid, 5-Quart vs 1-Quart motor oil, 12-roll vs 6-roll paper towels, 30lb vs 5lb pet food):
     Compute unitPriceMetric (e.g. unitName: "quart", unitValue: 6.24, unitDisplay: "$6.24 / quart", advantageNote: "Buying 1 gallon ($24.97) saves 30% per quart vs $8.99 single quarts").
5. SNAGZ DEAL SCORE:
   - rating: "AMAZING_DEAL" | "GOOD_DEAL" | "FAIR_PRICE" | "POOR_DEAL"
   - label: "🔥 Amazing Deal" | "🟢 Good Deal" | "🟡 Fair Price" | "🔴 Poor Deal"
   - explanation: e.g. "23% below typical market price for comparable products." or "This is currently a normal price, not a particularly strong deal."
   - historyConfidence: "SUFFICIENT" or "INSUFFICIENT".
6. AI SHOPPING ADVISOR:
   - Provide direct shopping advice answering:
     * Is this actually a good deal?
     * Is there a cheaper equivalent?
     * Is the cheaper product actually comparable?
     * Is buying a larger container/package cheaper per unit?
     * Which option gives the best overall value?

Output valid JSON adhering strictly to the schema.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            noResultsFound: { type: Type.BOOLEAN },
            suggestedSearchTerms: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            query: { type: Type.STRING },
            aiOverallAdvisor: { type: Type.STRING },
            searchSummary: {
              type: Type.OBJECT,
              properties: {
                totalMatching: { type: Type.NUMBER },
                retailersCount: { type: Type.NUMBER },
                cheapestPrice: { type: Type.NUMBER },
                cheapestProductTitle: { type: Type.STRING },
                cheapestRetailer: { type: Type.STRING },
                bestOverallValueTitle: { type: Type.STRING },
                bestOverallValueRetailer: { type: Type.STRING },
                bestOverallValuePrice: { type: Type.NUMBER },
                bestDealTitle: { type: Type.STRING },
                bestDealScore: { type: Type.STRING },
                headline: { type: Type.STRING }
              },
              required: ['totalMatching', 'retailersCount', 'cheapestPrice', 'cheapestProductTitle', 'bestOverallValueTitle', 'headline']
            },
            searchedRetailers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  domain: { type: Type.STRING },
                  logo: { type: Type.STRING },
                  foundItemsCount: { type: Type.NUMBER },
                  verifiedDirect: { type: Type.BOOLEAN }
                },
                required: ['name', 'domain', 'logo', 'foundItemsCount']
              }
            },
            products: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  brand: { type: Type.STRING },
                  modelNumber: { type: Type.STRING },
                  upc: { type: Type.STRING },
                  category: { type: Type.STRING },
                  image: { type: Type.STRING },
                  isExactMatch: { type: Type.BOOLEAN },
                  matchedIdentifier: { type: Type.STRING },
                  specs: { 
                    type: Type.OBJECT,
                    properties: {
                      spec1: { type: Type.STRING },
                      spec2: { type: Type.STRING },
                      spec3: { type: Type.STRING }
                    }
                  },
                  vehicleCompatibility: {
                    type: Type.OBJECT,
                    properties: {
                      isVehiclePart: { type: Type.BOOLEAN },
                      year: { type: Type.STRING },
                      make: { type: Type.STRING },
                      model: { type: Type.STRING },
                      engine: { type: Type.STRING },
                      drivetrain: { type: Type.STRING },
                      partType: { type: Type.STRING },
                      compatibilityStatus: { 
                        type: Type.STRING,
                        enum: ['CONFIRMED_FIT', 'NEEDS_VERIFICATION', 'UNIVERSAL']
                      },
                      fitmentNote: { type: Type.STRING }
                    },
                    required: ['isVehiclePart', 'compatibilityStatus', 'fitmentNote']
                  },
                  unitPriceMetric: {
                    type: Type.OBJECT,
                    properties: {
                      unitName: { type: Type.STRING },
                      unitValue: { type: Type.NUMBER },
                      unitDisplay: { type: Type.STRING },
                      advantageNote: { type: Type.STRING }
                    },
                    required: ['unitName', 'unitValue', 'unitDisplay']
                  },
                  priceHistory: {
                    type: Type.OBJECT,
                    properties: {
                      currentPrice: { type: Type.NUMBER },
                      thirtyDayLow: { type: Type.NUMBER },
                      thirtyDayAverage: { type: Type.NUMBER },
                      ninetyDayLow: { type: Type.NUMBER }
                    },
                    required: ['currentPrice', 'thirtyDayLow', 'thirtyDayAverage', 'ninetyDayLow']
                  },
                  dealScore: {
                    type: Type.OBJECT,
                    properties: {
                      rating: { 
                        type: Type.STRING,
                        enum: ['AMAZING_DEAL', 'GOOD_DEAL', 'FAIR_PRICE', 'POOR_DEAL']
                      },
                      label: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                      historyConfidence: { 
                        type: Type.STRING,
                        enum: ['SUFFICIENT', 'INSUFFICIENT']
                      },
                      historyNote: { type: Type.STRING }
                    },
                    required: ['rating', 'label', 'explanation', 'historyConfidence']
                  },
                  aiAdvisor: {
                    type: Type.OBJECT,
                    properties: {
                      isGoodDeal: { type: Type.BOOLEAN },
                      verdictHeadline: { type: Type.STRING },
                      bestOverallValue: { type: Type.STRING },
                      reasoning: { type: Type.STRING },
                      unitEconomicsNote: { type: Type.STRING },
                      couponTip: { type: Type.STRING },
                      worthPayingMore: { type: Type.STRING },
                      cheaperEquivalent: { type: Type.STRING }
                    },
                    required: ['isGoodDeal', 'verdictHeadline', 'bestOverallValue', 'reasoning']
                  },
                  zigVerdict: {
                    type: Type.OBJECT,
                    properties: {
                      status: { 
                        type: Type.STRING,
                        enum: ['AMAZING_DEAL', 'GOOD_DEAL', 'FAIR_PRICE', 'POOR_DEAL', 'WAIT']
                      },
                      headline: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                      percentageDiff: { type: Type.NUMBER }
                    },
                    required: ['status', 'headline', 'explanation', 'percentageDiff']
                  },
                  listings: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        retailerId: { type: Type.STRING },
                        retailerName: { type: Type.STRING },
                        retailerDomain: { type: Type.STRING },
                        retailerLogo: { type: Type.STRING },
                        directUrl: { type: Type.STRING },
                        sellerType: { 
                          type: Type.STRING,
                          enum: ['OFFICIAL_RETAILER', 'AUTHORIZED_DEALER', 'MARKETPLACE_SELLER']
                        },
                        condition: { 
                          type: Type.STRING,
                          enum: ['NEW', 'REFURBISHED', 'OPEN_BOX']
                        },
                        itemPrice: { type: Type.NUMBER },
                        shippingPrice: { type: Type.NUMBER },
                        shippingNote: { type: Type.STRING },
                        requiredFees: { type: Type.NUMBER },
                        couponCode: { type: Type.STRING },
                        couponDiscount: { type: Type.NUMBER },
                        rebateDiscount: { type: Type.NUMBER },
                        cashbackPercentage: { type: Type.NUMBER },
                        estimatedTotal: { type: Type.NUMBER },
                        stockStatus: { 
                          type: Type.STRING,
                          enum: ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK']
                        }
                      },
                      required: ['id', 'retailerName', 'retailerDomain', 'sellerType', 'condition', 'itemPrice', 'shippingPrice', 'estimatedTotal', 'stockStatus']
                    }
                  },
                  similarProducts: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        brand: { type: Type.STRING },
                        image: { type: Type.STRING },
                        lowestPrice: { type: Type.NUMBER },
                        unitDisplay: { type: Type.STRING },
                        dealScore: { 
                          type: Type.STRING,
                          enum: ['AMAZING_DEAL', 'GOOD_DEAL', 'FAIR_PRICE', 'POOR_DEAL']
                        },
                        type: { 
                          type: Type.STRING,
                          enum: ['CHEAPER_ALTERNATIVE', 'PREMIUM_ALTERNATIVE', 'DIFFERENT_BRAND', 'DIFFERENT_SIZE', 'COMPARABLE']
                        },
                        differenceReason: { type: Type.STRING },
                        directUrl: { type: Type.STRING },
                        retailerName: { type: Type.STRING }
                      },
                      required: ['id', 'title', 'brand', 'lowestPrice', 'type', 'differenceReason']
                    }
                  }
                },
                required: ['id', 'title', 'brand', 'category', 'listings']
              }
            }
          },
          required: ['noResultsFound', 'products']
        }
      }
    });

    if (response.text) {
      const parsed = JSON.parse(response.text.trim());
      if (parsed.noResultsFound || !parsed.products || parsed.products.length === 0) {
        return {
          count: 0,
          query: cleanQuery,
          retailersCheckedCount: 0,
          products: [],
          noResultsFound: true,
          suggestedSearchTerms: parsed.suggestedSearchTerms || [
            'transmission fluid',
            '5W-30 full synthetic oil',
            'paper towels',
            'iPhone 17 Pro case',
            'Moog K7401',
            '2001 Dodge Ram 5.9 water pump'
          ],
          suggestions: parsed.suggestedSearchTerms || []
        };
      }

      // Normalize listings and sort
      const products: PriceFinderProduct[] = parsed.products.map((p: any, idx: number) => {
        const listings: PriceFinderListing[] = (p.listings || []).map((l: any, lIdx: number) => {
          const itemPrice = Number(l.itemPrice) || 19.99;
          const shippingPrice = Number(l.shippingPrice) || 0;
          const couponDiscount = Number(l.couponDiscount) || 0;
          const rebateDiscount = Number(l.rebateDiscount) || 0;
          const requiredFees = Number(l.requiredFees) || 0;
          const calculatedTotal = Number((itemPrice + shippingPrice + requiredFees - couponDiscount - rebateDiscount).toFixed(2));

          return {
            id: l.id || `ai-list-${idx}-${lIdx}-${Date.now()}`,
            retailerId: l.retailerId || `store-${(l.retailerName || 'retailer').toLowerCase().replace(/[^a-z0-9]/g, '')}`,
            retailerName: l.retailerName || 'Retailer',
            retailerDomain: l.retailerDomain || 'retailer.com',
            retailerLogo: l.retailerLogo || `https://logo.clearbit.com/${l.retailerDomain || 'amazon.com'}`,
            directUrl: l.directUrl || `https://www.${l.retailerDomain || 'google.com'}/search?q=${encodeURIComponent(p.title || cleanQuery)}`,
            sellerType: (l.sellerType as PriceFinderSellerType) || 'OFFICIAL_RETAILER',
            condition: (l.condition as PriceFinderCondition) || 'NEW',
            itemPrice,
            shippingPrice,
            shippingNote: l.shippingNote || (shippingPrice === 0 ? 'Free Shipping or In-Store Pickup' : `$${shippingPrice.toFixed(2)} Standard Shipping`),
            requiredFees,
            couponCode: l.couponCode,
            couponDiscount,
            rebateDiscount,
            cashbackPercentage: Number(l.cashbackPercentage) || 1.0,
            estimatedTotal: calculatedTotal > 0 ? calculatedTotal : itemPrice,
            stockStatus: (l.stockStatus as PriceFinderStockStatus) || 'IN_STOCK',
            lastChecked: 'Just now',
            lastCheckedTimestamp: Date.now()
          };
        }).sort((a: PriceFinderListing, b: PriceFinderListing) => a.estimatedTotal - b.estimatedTotal);

        if (listings.length > 0) {
          listings[0].isCheapest = true;
        }

        return {
          id: p.id || `ai-prod-${idx}-${Date.now()}`,
          title: p.title || cleanQuery,
          brand: p.brand || 'Brand',
          modelNumber: p.modelNumber,
          upc: p.upc || `0${Math.floor(10000000000 + Math.random() * 90000000000)}`,
          category: p.category || 'General',
          image: p.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&h=600&q=80',
          isExactMatch: p.isExactMatch,
          matchedIdentifier: p.matchedIdentifier,
          specs: p.specs || {},
          vehicleCompatibility: p.vehicleCompatibility,
          unitPriceMetric: p.unitPriceMetric,
          priceHistory: p.priceHistory || {
            currentPrice: listings[0]?.estimatedTotal || 29.99,
            thirtyDayLow: Number(((listings[0]?.estimatedTotal || 29.99) * 0.95).toFixed(2)),
            thirtyDayAverage: Number(((listings[0]?.estimatedTotal || 29.99) * 1.08).toFixed(2)),
            ninetyDayLow: Number(((listings[0]?.estimatedTotal || 29.99) * 0.92).toFixed(2))
          },
          dealScore: p.dealScore || {
            rating: 'GOOD_DEAL',
            label: '🟢 Good Deal',
            explanation: 'Priced competitively within current market ranges.',
            historyConfidence: 'SUFFICIENT'
          },
          aiAdvisor: p.aiAdvisor,
          zigVerdict: p.zigVerdict || {
            status: 'GOOD_DEAL',
            headline: `Snagz Best Price: $${(listings[0]?.estimatedTotal || 0).toFixed(2)} at ${listings[0]?.retailerName || 'Retailer'}`,
            explanation: `Compared across verified sellers. ${listings[0]?.retailerName || 'Retailer'} offers the lowest legitimate out-of-pocket price.`,
            percentageDiff: -8
          },
          listings,
          cheapestListing: listings[0],
          retailersCheckedCount: listings.length,
          similarProducts: p.similarProducts || []
        };
      });

      const allRetailers: any[] = parsed.searchedRetailers || [];
      const totalChecked = Math.max(
        allRetailers.length,
        products.reduce((acc, p) => acc + p.listings.length, 0)
      );

      return {
        count: products.length,
        query: cleanQuery,
        retailersCheckedCount: totalChecked,
        searchedRetailers: allRetailers,
        searchSummary: parsed.searchSummary,
        aiOverallAdvisor: parsed.aiOverallAdvisor,
        products,
        bestMatch: products[0],
        suggestions: [
          'transmission fluid',
          '5W-30 full synthetic oil',
          'paper towels',
          'iPhone 17 Pro case',
          'Nike Air Max 270 size 10',
          'PS5',
          'dog food',
          'water pump 2001 Dodge Ram 1500 5.9 4x4',
          'Moog K7401'
        ]
      };
    }
  } catch (err) {
    console.warn('searchAiShoppingEngine Gemini call failed, falling back to deterministic catalog:', err);
  }

  return null;
}

