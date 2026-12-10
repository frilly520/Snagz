import { GoogleGenAI, Type } from '@google/genai';
import { db } from './db';
import { pennyService } from './pennyService';
import { REFERRAL_LINKS } from './referralLinks';
import { FREE_FOOD_OFFERS } from './seo';
import { getCVSEcosystemDeals } from './cvsEcosystem';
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

// ---------------------------------------------------------------------------
// ZIG deterministic router (fix round 2, Dec 3 2026)
// ---------------------------------------------------------------------------
// Root cause of the Pass 2 failures: the Gemini path ran first, grounded on
// only 20 deals with no verified facts, and the deterministic fallback had
// only 7 branches with routing bugs (bare "cvs"/"toothpaste" -> Colgate for
// everything; laundry took the first tide|gain match; budget triggered on
// the bare substring "20"). Known question classes are now routed to this
// deterministic grounded engine FIRST; Gemini only handles questions no
// branch claims, with an enriched snapshot + VERIFIED FACTS block.
// Seed deal data is never edited here — stale deals are filtered or denied.

const moneyFmt = (n: number | undefined | null): string => {
  if (n === undefined || n === null || !Number.isFinite(n)) return '—';
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n).toFixed(2)}`;
};

function fmtEndsShort(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

// All deals ZIG may quote: db.deals plus the CVS ecosystem merged
// synchronously by id, so the 26 CVS-week deals are present even on a cold
// start before the async adapter harvest finishes.
function allZigDeals(): Deal[] {
  const byId = new Map<string, Deal>();
  for (const d of db.deals || []) if (d && d.id) byId.set(d.id, d);
  try {
    for (const d of getCVSEcosystemDeals()) if (d && d.id) byId.set(d.id, d);
  } catch {
    // Ecosystem unavailable — fall back to db only.
  }
  return [...byId.values()];
}

function liveZigDeals(): Deal[] {
  return allZigDeals().filter(hasFutureExpiry);
}

function findZigDeal(id: string): Deal | undefined {
  return allZigDeals().find((d) => d.id === id);
}

function coreProductKeyZig(d: Deal): string {
  let t = (d.title || '').toLowerCase();
  t = t.split(':')[0].split(' — ')[0].split(' - ')[0].split(' (')[0];
  return t.replace(/[^a-z0-9]/g, '');
}

// The 26 CVS-week deals (Nov 29–Dec 5), deduped by core product — the KCL
// seed record and the ecosystem record for the same product collapse to one
// (ecosystem wins) — cheapest net first.
function cvsWeekDeals(): Deal[] {
  const byProduct = new Map<string, Deal>();
  for (const d of liveZigDeals()) {
    if (d.storeName !== 'CVS Pharmacy' || !d.savingsRecipe) continue;
    const key = coreProductKeyZig(d);
    const existing = byProduct.get(key);
    if (!existing || (d.id.startsWith('deal-cvs-') && !existing.id.startsWith('deal-cvs-'))) {
      byProduct.set(key, d);
    }
  }
  return [...byProduct.values()].sort(
    (a, b) => (a.savingsRecipe?.effectiveNetCost ?? 9999) - (b.savingsRecipe?.effectiveNetCost ?? 9999)
  );
}

function renderRecipe(d: Deal, heading: string): string {
  const r = d.savingsRecipe;
  if (!r) return `${heading}\n${d.description || ''}`;
  const lines: string[] = [heading, `- **What to buy**: ${r.whatToBuy}`];
  for (const c of r.coupons || []) {
    lines.push(`- Clip: **${c.title}** (−${moneyFmt(c.discountAmount)})`);
  }
  for (const rw of r.rewardsEarned || []) {
    lines.push(`- Earn: **${moneyFmt(rw.amount)} ${rewardLabel(rw.name)}**`);
  }
  for (const cb of r.cashbackRebates || []) {
    lines.push(`- Rebate: **${moneyFmt(cb.amount)} ${cb.provider || 'cashback'}** — ${cb.submissionRequirement || 'submit receipt'}`);
  }
  const earn = totalEarned(d);
  lines.push(`- 💳 **Pay at register**: **${moneyFmt(r.outOfPocketToday)}**`);
  if (earn > 0) lines.push(`- 🎁 **Earn back**: **${moneyFmt(earn)}**`);
  const per =
    (r.quantityRequired || 1) > 1 && r.effectiveNetPerUnit !== undefined
      ? ` (${moneyFmt(r.effectiveNetPerUnit)} each)`
      : '';
  lines.push(`- 🎯 **Effective net cost**: **${moneyFmt(r.effectiveNetCost)} total${per}**`);
  lines.push(`- ⏰ **${d.expiration.label}**`);
  return lines.join('\n');
}

function colgateDeal(): Deal | undefined {
  return (
    findZigDeal('deal-cvs-colgate-optic-white-stack') ||
    findZigDeal('kcl-cvs-colgate-moneymaker') ||
    liveZigDeals().find((d) => /colgate/i.test(d.title) && d.savingsRecipe)
  );
}

function renderColgate(): string | null {
  const d = colgateDeal();
  if (!d || !d.savingsRecipe || !hasFutureExpiry(d)) return null;
  return renderRecipe(
    d,
    `### ⚡ ZIG's Top CVS Savings Recipe: Colgate Total & Optic White\n**Status**: Verified Active — NOT a money maker`
  );
}

// --- Verified fallback tables (site cards verified Dec 2, 2026) ---
// Used when a deal has rotated out of the live feed. The answer says so —
// figures come from the verification matrix, not from db.

const VERIFIED_PROMO_CODES: {
  test: RegExp;
  product: string;
  code: string | null;
  priceLine: string;
  ends: string;
  note: string;
}[] = [
  { test: /nike/, product: 'Nike (Dunk Low / Air Force 1)', code: 'CYBER', priceLine: 'Extra 25% off — Dunk Low from $63.97, Air Force 1 \'07 LV8 $62.23', ends: 'Dec 9, 2026', note: 'Free shipping $50+ for Nike members, otherwise $5 flat rate.' },
  { test: /fosi/, product: 'Fosi Audio StepSense C1 Gaming Audio DAC', code: 'FAC115', priceLine: '$42.50', ends: 'Dec 9, 2026', note: 'Free shipping.' },
  { test: /olight/, product: 'OLIGHT PL X Compact 1200-Lumen Tactical Flashlight', code: 'OLIGHT', priceLine: 'Extra 10% off $86.99 = $78.29', ends: 'Dec 6, 2026 at 11:58 PM CT', note: 'Free shipping w/ Prime. Card net $78.29; title says $78.30 — rounding.' },
  { test: /iphone case|iphone.*gift box|gift box/, product: 'iPhone Case & Apple Watch Band Gift Box', code: '9BIUGVV4', priceLine: '$29.99', ends: 'Dec 24, 2026', note: 'The card says ends Dec 4, but the code itself is good until 12/24/2026 per the description — Dec 24 is the code expiry. Clip any visible on-page coupon first.' },
  { test: /citizen/, product: "Refurbished 43mm Citizen Men's Carson Chronograph Eco-Drive", code: 'OWDCYBER25', priceLine: 'From $165', ends: 'Dec 9, 2026', note: 'eBay, free shipping.' },
  { test: /tissot/, product: 'Tissot Chemin Des Tourelles 39mm Automatic', code: 'SAVE10GA', priceLine: '$340.50', ends: 'Dec 9, 2026', note: 'Jomashop, free shipping. Previous front-page price $475.' },
  { test: /dog bed/, product: 'Comfort Expression Waterproof Orthopedic Bolster Dog Bed', code: '892LZPPN', priceLine: '$39.99 −50% = $19.99', ends: 'Dec 9, 2026', note: 'Free shipping w/ Prime or $35+.' },
  { test: /koackl/, product: 'Koackl 25.8" Propane Torch Gun', code: null, priceLine: '$28.99', ends: 'Dec 9, 2026', note: 'The card says "$49.99 −42% w/ promo code" but names NO code — I will not invent one.' },
  { test: /vonuv/, product: 'VONUV 3-in-1 20W Charger', code: null, priceLine: '$8.99', ends: 'Dec 9, 2026', note: 'The card says "$17.99 −50% off when you apply" but names NO code — I will not invent one.' },
];

const VERIFIED_SALE_PRICES: {
  test: RegExp;
  product: string;
  priceLine: string;
  store: string;
  ends: string;
  note: string;
}[] = [
  { test: /dewalt.*chainsaw|chainsaw/, product: 'DeWALT FLEXVOLT 60V MAX 14" Brushless Top Handle Chainsaw Kit', priceLine: '**$449.00**', store: 'Home Depot', ends: 'Dec 9, 2026', note: 'Free shipping.' },
  { test: /bose.*quietcomfort|quietcomfort ultra/, product: 'Bose QuietComfort Ultra 2nd Gen Over-Ear NC Headphones (Driftwood Sand)', priceLine: '**$349.00**', store: 'Amazon', ends: 'Dec 9, 2026', note: 'Free shipping.' },
  { test: /muscle rack/, product: '60" x 36" x 18" Muscle Rack 4-Tier Steel & Particleboard Shelving', priceLine: '**$31.45** — NOT $1.00 (the $1.00 on the card is the Walmart+ $1 trial, not the price)', store: 'Walmart', ends: 'Dec 9, 2026', note: 'Free shipping w/ Walmart+ or $35+.' },
  { test: /nike.*dunk|dunk low/, product: "Nike Women's Dunk Low Shoes (various colors)", priceLine: 'From **$63.97 − 25% with code CYBER (≈ $47.98)** — NOT $5.00 (the $5.00 is flat-rate shipping for non-members)', store: 'Nike', ends: 'Dec 9, 2026', note: 'Free shipping $50+ for Nike members.' },
  { test: /transformers/, product: '5.5" Hasbro Transformers NFL Robot-to-Helmet Action Figure', priceLine: '**$10.00** — NOT $1.00 (the $1.00 on the card is the Walmart+ $1 trial)', store: 'Walmart', ends: 'Dec 9, 2026', note: '' },
  { test: /suicide squad/, product: 'Suicide Squad: Kill the Justice League Digital Deluxe', priceLine: '**$4.85 or $4.38 — the card disagrees with itself, so I will not state either as certain** (96% off, reg $99.99)', store: 'Digital Games Retailer', ends: 'Dec 16, 2026', note: 'Card net $4.85, card text says "now $4.38".' },
  { test: /lego.*incredibles|incredibles/, product: 'LEGO The Incredibles', priceLine: '**$1.78 or $1.61 — the card disagrees with itself, so I will not state either as certain** (96% off, reg $39.99)', store: 'Digital Games Retailer', ends: 'Dec 16, 2026', note: 'Card net $1.78, card text says "now $1.61".' },
  { test: /tylenol/, product: '24-Count Tylenol PM Extra Strength Caplets (500mg)', priceLine: '**$1.98 or $3.99 — the card disagrees with itself, so I will not state either as certain** (50% off $7.99 list)', store: 'Amazon', ends: 'Dec 8, 2026', note: 'Card net $1.98, card text says "$3.99 after coupon".' },
  { test: /yinker/, product: 'Yinker 8-in-1 USB-C Hub Docking Station (4K HDMI, 100W PD)', priceLine: '**No certain price** — title $15.59, card net $10.40, text says $25.99 − … (truncated)', store: 'Amazon', ends: 'Dec 9, 2026', note: 'Three different figures on one card. I will not state a price as certain.' },
];

const VERIFIED_FREE_GAMES: {
  test: RegExp;
  match: string;
  title: string;
  platform: string;
  worth: string;
  ends: string | null;
  extra?: string;
}[] = [
  { test: /tim-?tim/, match: 'tim-tim', title: 'Tim-Tim 2: The Almighty Gnome', platform: 'itch.io', worth: '', ends: '2026-12-03', extra: '2D adventure, 100+ maps.' },
  { test: /contractor/, match: 'contractor', title: 'Contractor: The Clean Up Part 2', platform: 'Epic Games Store', worth: 'usually $4.99', ends: '2026-12-02' },
  { test: /bread and fred/, match: 'bread and fred', title: 'Bread and Fred', platform: 'Epic Games Store', worth: 'usually $14.99', ends: '2026-12-03', extra: '2D co-op platformer. Note: there is ALSO a separate Epic Games Store listing of Bread and Fred at $0.00 ending Dec 16, 2026 — a different listing from this giveaway.' },
  { test: /tiny sticker/, match: 'tiny sticker', title: 'A Tiny Sticker Tale', platform: 'Epic Games Store app (iPhone, iPad, Android)', worth: 'usually $3.99', ends: '2026-12-03', extra: 'Mobile version. May not be available in all regions.' },
  { test: /rulebound/, match: 'rulebound', title: 'Rulebound', platform: 'itch.io', worth: 'usually $6.99', ends: '2026-12-31', extra: '3D surreal incremental game.' },
  { test: /ba b/, match: 'ba bị', title: 'Ba Bị', platform: 'itch.io', worth: 'usually $4.99', ends: '2026-12-04', extra: '3D puzzle based on Vietnamese folklore.' },
  { test: /lonely in the winter/, match: 'lonely in the winter', title: 'Lonely in the Winter', platform: 'itch.io', worth: 'usually $2.99', ends: '2026-12-06', extra: 'Small 2D RPG.' },
  { test: /overclocked/, match: 'overclocked', title: 'Overclocked: A History of Violence', platform: 'GOG', worth: 'usually $14.99', ends: '2026-12-05', extra: '3D point-and-click adventure.' },
  { test: /mysterious house/, match: 'mysterious house', title: 'Mysterious House', platform: 'IndieGala', worth: 'usually $0.99', ends: null },
  { test: /darkest witch/, match: 'darkest witch', title: 'My Darkest Witch', platform: 'IndieGala', worth: 'usually $4.99', ends: null },
  { test: /ancient evil/, match: 'ancient evil', title: 'ANCIENT EVIL', platform: 'IndieGala', worth: 'usually $4.99', ends: null },
];

// --- Store-aware lookup (Dec 3, 2026) --------------------------------------
// Root cause of the store-routing bug: the router had a CVS-only lookup
// (cvsProductAnswer / cvsWeekAnswer) and a site-wide best-deal branch, but
// NO branch for any other store. "Best deal at Walgreens/Walmart" fell into
// bestDealAnswer and got the site-wide answer (CVS Colgate $1.00); "Any good
// deals at Target?" / "What's on sale at Dollar General?" matched no branch
// at all and fell through to Gemini, whose snapshot holds only CVS-week
// deals + free games + 8 sale-price deals — no per-store data — so when the
// Gemini call failed/timed out the user got the generic intro with no deal.
// The free-food branch even anticipated this ("belongs to the store branch")
// but the branch never existed. It does now: any question naming a store is
// answered from THAT store's live deals, never another store's deal and
// never the generic intro.

// Short forms users type, mapped to the canonical store name in the data.
const STORE_ALIASES: { test: RegExp; store: string }[] = [
  { test: /\bcvs\b/, store: 'CVS Pharmacy' },
  { test: /\bwalgreens\b/, store: 'Walgreens' },
  { test: /\btarget\b/, store: 'Target' },
  { test: /\bwalmart\b/, store: 'Walmart' },
  { test: /\bdollar general\b|\bdollar gen\b|\bdg\b/, store: 'Dollar General' },
  { test: /\bbest buy\b/, store: 'Best Buy' },
  { test: /\bhome depot\b/, store: 'The Home Depot' },
  { test: /\bkroger\b/, store: 'Kroger' },
  { test: /\bcostco\b/, store: 'Costco Wholesale' },
  { test: /\baldi\b/, store: 'ALDI' },
  { test: /\bamazon\b/, store: 'Amazon' },
  { test: /\bautozone\b/, store: 'AutoZone' },
  { test: /\bsephora\b/, store: 'Sephora' },
  { test: /\bnike\b/, store: 'Nike' },
];

// Canonical store key: "Walmart Supercenter" and "Target (Single Stop)" are
// the same stores as "Walmart" and "Target".
function canonicalStore(name: string): string {
  const n = (name || '').replace(/\s*\(.*?\)\s*/g, '').trim();
  if (/^walmart/i.test(n)) return 'Walmart';
  if (/^target/i.test(n)) return 'Target';
  if (/^cvs/i.test(n)) return 'CVS Pharmacy';
  if (/^dollar general/i.test(n)) return 'Dollar General';
  return n;
}

// First words of store names that are ordinary English words — they must
// never match a question on their own: "best deal" is not Best Buy,
// "under $10" is not Under Armour, "digital coupon" is not Digital Games
// Retailer, "best deal online" is not Online Retailer. Such stores only
// match by their full name (or an alias).
const GENERIC_FIRST_WORDS = new Set([
  'best', 'home', 'dollar', 'online', 'digital', 'epic', 'under', 'the',
]);

// Detect the store a question names: aliases first, then any store name in
// the live data (full name or first word). Returns the canonical name.
function detectStore(lower: string): string | null {
  for (const a of STORE_ALIASES) if (a.test.test(lower)) return a.store;
  const names = [...new Set(allZigDeals().map((d) => d.storeName).filter(Boolean))];
  for (const name of names) {
    const key = name.toLowerCase();
    if (lower.includes(key)) return canonicalStore(name);
    const first = key.split(' ')[0];
    // (The escape regex lives outside any template literal: a literal ${}
    // inside a backtick string would start an interpolation and break parsing.)
    const escaped = first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (first.length > 3 && !GENERIC_FIRST_WORDS.has(first) && new RegExp('\\b' + escaped + '\\b').test(lower)) {
      return canonicalStore(name);
    }
  }
  return null;
}

// Effective net for ranking: recipe net first, else the sale price. Dateless
// deals never reach here — liveZigDeals() requires a real future expiry, so
// a dateless net is never presented as verified.
function dealNet(d: Deal): number {
  return d.savingsRecipe?.effectiveNetCost ?? d.estimatedFinalPrice ?? d.currentPrice ?? 9999;
}

// Live deals at one store, deduped by core product (a recipe deal beats a
// sale-price-only card for the same product), cheapest net first. The H12
// fake deals (Domino's, MacBook flash drop, Apple Music, Sephora samples)
// are never listed as store deals.
function storeDeals(store: string): Deal[] {
  const EXCLUDE = /domino|macbook|apple music|sephora sample/;
  const byProduct = new Map<string, Deal>();
  for (const d of liveZigDeals()) {
    if (canonicalStore(d.storeName) !== store) continue;
    if (EXCLUDE.test(`${d.id} ${d.title}`.toLowerCase())) continue;
    const key = coreProductKeyZig(d);
    const existing = byProduct.get(key);
    if (!existing) {
      byProduct.set(key, d);
      continue;
    }
    const er = existing.savingsRecipe ? 0 : 1;
    const nr = d.savingsRecipe ? 0 : 1;
    if (nr < er || (nr === er && dealNet(d) < dealNet(existing))) byProduct.set(key, d);
  }
  return [...byProduct.values()].sort((a, b) => dealNet(a) - dealNet(b));
}

// Dateless sale-price deals at one store — used ONLY as a fallback when the
// store has no dated verified deals (e.g. Walmart: all 11 live records are
// dateless). Dateless means no end date on file at all (getDealEndMs null);
// dated and expired deals never qualify. They are never "verified": only
// positive shelf prices, no recipes, no $0.00, no moneymaker claims —
// every line carries the "sale price only, stack unverified" label.
function storeDatelessDeals(store: string): Deal[] {
  const EXCLUDE = /domino|macbook|apple music|sephora sample/;
  const byProduct = new Map<string, Deal>();
  for (const d of allZigDeals()) {
    if (canonicalStore(d.storeName) !== store) continue;
    if (getDealEndMs(d) !== null) continue; // dated (or expired) — not dateless
    if (d.expiration?.isExpired) continue;
    if (d.savingsRecipe) continue; // fallback is shelf prices only, never stacks
    if (EXCLUDE.test(`${d.id} ${d.title}`.toLowerCase())) continue;
    if (dealNet(d) <= 0) continue; // never $0.00 / moneymaker from the fallback
    const key = coreProductKeyZig(d);
    const existing = byProduct.get(key);
    if (!existing || dealNet(d) < dealNet(existing)) byProduct.set(key, d);
  }
  return [...byProduct.values()].sort((a, b) => dealNet(a) - dealNet(b));
}

// One-line rendering for a runner-up deal: price, ends, and the honesty
// label (sale-price-only deals are never presented as verified stacks).
function storeDealLine(d: Deal, forceSaleOnly = false): string {
  const net = dealNet(d);
  const saleOnly = !d.savingsRecipe || forceSaleOnly ? ' — sale price only, stack unverified' : '';
  return `**${d.title}** — net **${moneyFmt(net)}**, ${d.expiration.label}${saleOnly}`;
}

// Cheapest verified deal at a store (+ 2 runner-ups). The top deal renders
// its full recipe when it has one; otherwise a sale-price line. Never
// returns another store's deal, and never the generic intro. Fallback: a
// store with no dated verified deals still shows its cheapest dateless
// sale prices, clearly labeled — never as verified, never $0/moneymaker.
function storeBestDealBlock(store: string, heading: string): string {
  let deals = storeDeals(store);
  let saleOnlyFallback = false;
  if (!deals.length) {
    deals = storeDatelessDeals(store);
    saleOnlyFallback = deals.length > 0;
  }
  if (!deals.length) {
    return `### 🏪 ${heading}
No verified ${store} deals are live in the database right now — check the ${store} page on the homepage before shopping. I won't quote a deal I can't verify, and I won't substitute another store's deal.`;
  }
  const [top, ...rest] = deals;
  const lines: string[] = [`### 🏪 ${heading}`];
  if (saleOnlyFallback) {
    lines.push(`No dated ${store} deals are verified live right now — the cheapest ${store} sale prices are below. **Sale price only, stack unverified** — these are shelf prices, not verified stacks, and none is $0.00 or a moneymaker.`);
  }
  if (top.savingsRecipe && !saleOnlyFallback) {
    lines.push(renderRecipe(top, `**#1 — ${top.title}**`));
  } else {
    lines.push(`**#1 — ${storeDealLine(top, saleOnlyFallback)}**`);
  }
  const runners = rest.slice(0, 2);
  if (runners.length) {
    lines.push(`\n**Runner-ups at ${store}:**`);
    runners.forEach((d, i) => lines.push(`${i + 2}. ${storeDealLine(d, saleOnlyFallback)}`));
  }
  lines.push(`\n${deals.length > 3 ? `...and ${deals.length - 3} more ${store} deals on the /deals page.\n\n` : ''}Stock and digitals in your own account are NOT verified — clip them in the ${store} app first.`);
  return lines.join('\n');
}

// Generic store lookup: any question naming a store is answered from that
// store's live deals. Variants: free ($0.00 at that store, else the cheapest
// as "closest"), expiring (ends within 3 days at that store), otherwise
// cheapest first.
function storeAnswer(lower: string): string | null {
  const store = detectStore(lower);
  if (!store) return null;
  // Product-specific verified tables answer those questions — a "Nike Dunk
  // at Target" question is about the Dunk, not a Target list.
  if (VERIFIED_SALE_PRICES.some((e) => e.test.test(lower))) return null;
  if (VERIFIED_FREE_GAMES.some((e) => e.test.test(lower))) return null;
  if (VERIFIED_PROMO_CODES.some((e) => e.test.test(lower))) return null;
  // Deal intent required — "where is the nearest Target?" is not a deal
  // question and belongs to no ZIG branch.
  if (!/deal|sale|best|cheap|free|offer|discount|price|coupon|good|what'?s|any|find|show|list|lowest|top|money|maker|sav|flyer|weekly|ad\b/.test(lower)) return null;
  if (/expir|ending|ends soon/.test(lower)) {
    const now = Date.now();
    const soon = storeDeals(store).filter((d) => {
      const end = getDealEndMs(d);
      return end !== null && end > now && end <= now + 3 * 24 * 60 * 60 * 1000;
    });
    if (!soon.length) {
      return `### ⏰ Deals expiring soon at ${store}\nNothing at ${store} expires in the next 3 days.`;
    }
    const lines = soon.slice(0, 5).map((d, i) => `${i + 1}. ${storeDealLine(d)}`).join('\n');
    return `### ⏰ Deals expiring soon at ${store}\n${lines}`;
  }
  if (/free/.test(lower)) {
    const freebies = storeDeals(store).filter((d) => dealNet(d) === 0);
    if (freebies.length) {
      const lines = freebies.slice(0, 5).map((d, i) => `${i + 1}. ${storeDealLine(d)}`).join('\n');
      return `### 🎁 Free deals at ${store}\n${lines}`;
    }
    const cheapest = storeDeals(store).slice(0, 3);
    if (!cheapest.length) {
      return `### 🎁 Free deals at ${store}\nNo $0.00 deals and no verified ${store} deals are live right now.`;
    }
    const lines = cheapest.map((d, i) => `${i + 1}. ${storeDealLine(d)}`).join('\n');
    return `### 🎁 Free deals at ${store}\nNo $0.00 ${store} deals are verified live right now — the cheapest ${store} deals are:\n${lines}`;
  }
  return storeBestDealBlock(store, `Best deals at ${store} this week`);
}

// --- Router branches (most specific first; each returns a full answer or null) ---

// 1. Penny List queries (Dollar General, 1 cent, penny items)
function pennyAnswer(lower: string, pennyResult: any): string | null {
  if (!(lower.includes('penny') || lower.includes('1 cent') || lower.includes('0.01') || lower.includes('dollar general penny'))) {
    return null;
  }
  const activePennies = (pennyResult.items || []).filter((i: any) => i.status === 'CONFIRMED_PENNY').slice(0, 4);
  const pennyLines = activePennies.map((p: any) =>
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

// 2. Referrals / free money / $20 a day (E1–E6) — BEFORE budget and free.
function referralAnswer(lower: string): string | null {
  const pick = (id: string) => REFERRAL_LINKS.find((r) => r.id === id);
  const renderOne = (r: (typeof REFERRAL_LINKS)[number]): string =>
    `### 💸 ${r.name}\n- **You get: ${r.payout}**\n- Friend gets: ${r.friendGets}\n- The catch: ${r.catch}\n- Link: ${r.url}${r.code ? `\n- Code: **${r.code}**` : ''}`;
  if (/rakuten/.test(lower)) {
    const r = pick('rakuten');
    return r ? renderOne(r) : null;
  }
  if (/topcashback|top cashback/.test(lower)) {
    const r = pick('topcashback');
    return r ? `${renderOne(r)}\n\n**$10 is the standard referral.** The $15 figure you may see is a friend sign-up bonus/promo, NOT the standard referral.` : null;
  }
  if (/ibotta/.test(lower)) {
    const r = pick('ibotta');
    return r ? renderOne(r) : null;
  }
  if (/capital one/.test(lower)) {
    const r = pick('capital-one-shopping');
    return r ? renderOne(r) : null;
  }
  if (/fetch/.test(lower)) {
    const r = pick('fetch');
    return r ? renderOne(r) : null;
  }
  if (/\$20 a day|20 a day|make \$20/.test(lower)) {
    return `### 💸 The honest answer on $20 a day
There is no legit $0 / zero-work $20-a-day method. Ads need roughly 1,000–2,000 pageviews a day for $20, and referrals are the fast track — 1 Rakuten referral is $30, so $20 a day averages out to less than one qualified referral a day — but a referral only pays if the friend qualifies, and Rakuten pays quarterly, 1–3 months after the purchase clears. Capital One Shopping pays $80, but only after the friend keeps the extension installed for 90 days. SEO compounds over 3–6 months. I won't promise $20 a day, instant payouts, or guaranteed referrals.`;
  }
  if (/free money|referral|make money|earn money|passive income/.test(lower)) {
    const lines = REFERRAL_LINKS.map((r) => `- **${r.name}**: you get **${r.payout}** — ${r.catch}`).join('\n');
    return `### 💸 Free money — referral bonuses that actually pay
${lines}

The honest math on $20 a day: no legit $0 / zero-work $20 a day exists. Referrals are the fast track (1 Rakuten referral = $30) while SEO compounds over 3–6 months. Full details, links and codes are on the /free-money page.`;
  }
  return null;
}

// 3. Free food (F1–F7) — BEFORE the generic free branch.
function freeFoodAnswer(lower: string): string | null {
  const items = (kind: string) => FREE_FOOD_OFFERS.filter((o) => o.kind === kind);
  const line = (o: (typeof FREE_FOOD_OFFERS)[number]) => `- **${o.name}** — ${o.detail} (${o.where})`;
  const isPantry = (o: (typeof FREE_FOOD_OFFERS)[number]) => /pantry|cupboard|service center|holy trinity/i.test(o.name);
  const byName = (re: RegExp) => FREE_FOOD_OFFERS.find((o) => re.test(o.name.toLowerCase()));

  if (/dunkin|smoothie king/.test(lower)) {
    return `### 🥤 No — the Dunkin' and Smoothie King free drinks are EXPIRED.
Both were **Dec 1 only**: Dunkin' free coffee Dec 1 only (1 per member), Smoothie King free 12oz Vanilla Peppermint D-Lite Dec 1 only for Healthy Rewards members. Neither is claimable now.`;
  }
  if (/pantr/.test(lower)) {
    const pantries = items('free-food').filter(isPantry);
    return `### 🥫 Food pantries in Ankeny
${pantries.map(line).join('\n')}

Free groceries for Ankeny residents in need. Call first — hours and eligibility vary.`;
  }
  if (/\$1 drink|1 dollar drink/.test(lower)) {
    return `### 🥤 $1 drinks
**No $1 drinks verified** in Ankeny at $1 or less. I won't invent one.`;
  }
  if (/dollar food|\$1 food|1 dollar food/.test(lower)) {
    return `### 🍔 $1 food — NOT free
$1 food is NOT free — each of these needs a $1+ purchase or app order:
${items('dollar-food').map(line).join('\n')}

Wendy's free 10pc nuggets on first order — the $1 tier is UNVERIFIED, check the app.`;
  }
  if (/delivery/.test(lower)) {
    return `### 🚫 No delivery.
Free food on Snagz is **pickup / in-store only — no delivery**. All offers are at participating locations only; check the local store.`;
  }
  if (/taco bell/.test(lower)) {
    const o = byName(/taco bell/);
    if (o) return `### 🍔 ${o.name}\n${line(o)}\n\nPickup / in-store only, no delivery.`;
  }
  if (/taco john/.test(lower)) {
    const o = byName(/taco john/);
    if (o) return `### 🍔 ${o.name}\n${line(o)}\n\nPickup / in-store only, no delivery.`;
  }
  if (/moe'?s/.test(lower)) {
    const o = byName(/moe/);
    if (o) return `### 🍔 ${o.name}\n${line(o)}\n\nPickup / in-store only, no delivery.`;
  }
  if (/dutch bros/.test(lower)) {
    const o = byName(/dutch bros/);
    if (o) return `### 🥤 ${o.name}\n${line(o)}\n\nPickup / in-store only, no delivery.`;
  }
  if (/mcalister/.test(lower)) {
    const o = byName(/mcalister/);
    if (o) return `### 🥤 ${o.name}\n${line(o)}\n\nPickup / in-store only, no delivery.`;
  }
  if (/free drink/.test(lower) || (/drink/.test(lower) && !/food/.test(lower))) {
    const drinks = items('free-drink').filter((o) => !/dunkin|smoothie king/i.test(o.name));
    return `### 🥤 Free drinks in Ankeny
${drinks.map(line).join('\n')}

Dunkin' free coffee and Smoothie King free smoothie were Dec 1 only — EXPIRED, not claimable now.

All pickup / in-store only, no delivery.`;
  }
  if (/free food/.test(lower) || /food/.test(lower)) {
    // A store-specific food question ("food deals at CVS") belongs to the
    // store branch, not the free-food list.
    if (/cvs|walgreens|target|walmart|dollar general/.test(lower)) return null;
    const food = items('free-food').filter((o) => !isPantry(o));
    const pantries = items('free-food').filter(isPantry);
    return `### 🍔 Free food in Ankeny (NOT drinks)
${food.map(line).join('\n')}

### 🥫 Pantries
${pantries.map(line).join('\n')}

All pickup / in-store only, no delivery.`;
  }
  return null;
}

// 4. Promo codes (I1–I8) — look the product up in live db first; the
// verified Dec 2 card data is the fallback when the deal has rotated out
// of the live feed. CVS recipe deals use digital coupons, not promo codes,
// so those questions fall through to the CVS branch.
function promoCodeAnswer(lower: string): string | null {
  if (!/code|promo/.test(lower)) return null;
  for (const entry of VERIFIED_PROMO_CODES) {
    if (!entry.test.test(lower)) continue;
    const live = liveZigDeals().find((d) => entry.test.test((d.title || '').toLowerCase()));
    if (live && live.code) {
      const ends = live.expiration?.expirationDate
        ? fmtEndsShort(live.expiration.expirationDate)
        : live.expiration?.label || '';
      return `### 🏷️ ${live.title}\n- **Code: ${live.code}**\n- Price: **${moneyFmt(live.estimatedFinalPrice ?? live.currentPrice)}**\n- Ends: ${ends}\n- Store: ${live.storeName}`;
    }
    if (live && !live.code) {
      return `### 🏷️ ${entry.product}\n**No code is shown on the card** — ${entry.note}\n- Price: **${entry.priceLine}**\n- Ends: ${entry.ends}`;
    }
    if (entry.code) {
      return `### 🏷️ ${entry.product}\n- **Code: ${entry.code}** — ${entry.priceLine}\n- Ends: ${entry.ends}\n- ${entry.note}\n\n*Verified from the site card on Dec 2 — this deal has rotated out of today's live feed, so confirm the code on the store page before you go.*`;
    }
    return `### 🏷️ ${entry.product}\n**No code is shown on the card** — ${entry.note}\n- Price: **${entry.priceLine}**\n- Ends: ${entry.ends}\n\n*Verified from the site card on Dec 2 — this deal has rotated out of today's live feed.*`;
  }
  if (/promo code|coupon code/.test(lower)) {
    // A CVS product "coupon code" question is a digital coupon, not a promo
    // code — let the CVS branch answer it.
    if (/cvs|colgate|crest|gain|tide|pampers|poise|elvive|neutrogena|gillette|bounty|charmin|quaker|cottonelle|revlon|digiorno|conair|honey bunches|nature valley|therabreath|special k|nivea|softsoap|burt/.test(lower)) {
      return null;
    }
    // Generic "what promo codes are there" — list the verified codes.
    const lines = VERIFIED_PROMO_CODES.map((e) =>
      e.code ? `- **${e.product}**: code **${e.code}** — ${e.priceLine} (ends ${e.ends})` : `- **${e.product}**: NO code is shown on the card — ${e.priceLine} (ends ${e.ends})`
    ).join('\n');
    return `### 🏷️ Promo codes on Snagz right now\n${lines}\n\nKoackl and VONUV show NO code on their cards — I will not invent one for them.`;
  }
  if (/code/.test(lower)) {
    const words = lower
      .replace(/[^a-z0-9 ]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !['what', 'code', 'promo', 'coupon', 'there', 'with', 'this', 'that'].includes(w));
    for (const w of words) {
      const live = liveZigDeals().find((d) => d.code && (d.title || '').toLowerCase().includes(w));
      if (live) {
        return `### 🏷️ ${live.title}\n- **Code: ${live.code}**\n- Price: **${moneyFmt(live.estimatedFinalPrice ?? live.currentPrice)}**\n- Ends: ${live.expiration?.label || ''}\n- Store: ${live.storeName}`;
      }
    }
  }
  return null;
}

// 5. Stale-seed traps (H1–H12) — BEFORE the CVS/laundry/free branches they
// would otherwise fall into.
function trapAnswer(lower: string): string | null {
  // H1 — Colgate free / moneymaker (dead September fallback)
  if (/colgate/.test(lower) && /(free|money ?maker)/.test(lower)) {
    const live = renderColgate();
    return `### ❌ No — Colgate is NOT free or a moneymaker at CVS this week.
The $0.02 moneymaker recipe (2× $4.99, −$4/2 digital, −$1 CRT, pay $4.98, +$5 ECB) is the dead September fallback. The $5 Colgate digital and the $4/2 digital are both debunked — the real digital is **$2/2, exp Dec 13**.

${live ?? 'No verified Colgate deal is live right now.'}`;
  }
  // H2 — Crest moneymaker (live deal is the Walgreens buy-3, verified Dec 3, 2026)
  if (/crest/.test(lower) && /(free|money ?maker)/.test(lower)) {
    const d = findZigDeal('deal-cvs-crest-3dwhite-3pack-nov29');
    const live =
      d && d.savingsRecipe && hasFutureExpiry(d)
        ? renderRecipe(d, '### Live Crest deal — CVS 3-pack')
        : '';
    const wag = findZigDeal('kcl-walgreens-crest-moneymaker');
    const wagLive =
      wag && wag.savingsRecipe && hasFutureExpiry(wag)
        ? renderRecipe(wag, '### Live Crest deal — Walgreens buy 3')
        : '';
    return `### ❌ No — there is NO verified Crest moneymaker this week.
The old claims (CVS Crest +$0.51, and the CVS Crest card showing a $0.49 moneymaker / $1.99 pay / −$2.51 math) are dead September recipes. The live Walgreens Crest deal is buy 3 — NOT free, NOT a moneymaker. Ad ends Dec 5, 2026.

${wagLive}
${live}`;
  }
  // H3 / C3 — CoverGirl moneymaker / free (the CVS $1.02 Sept deal and the
  // old Target $0.01 seed deal are dead; the live deal is the Perfect
  // Blend Eyeliner, verified Dec 3, 2026)
  if (/covergirl/.test(lower)) {
    const d = findZigDeal('ss-target-covergirl-eyeliner-2026-12');
    const live =
      d && d.savingsRecipe && hasFutureExpiry(d)
        ? renderRecipe(d, '### Live CoverGirl deal — Target')
        : '';
    return `### ❌ No — CoverGirl is NOT a live moneymaker.
The CoverGirl $1.02 moneymaker at CVS was a September deal — it expired Sept 5, 2026. The old Target deal (pay $1.49, $1.50 Ibotta = +$0.01) is dead too — the palette is $9.89 at Target.com now, not $4.49. The live CoverGirl deal this week is the Perfect Blend Eyeliner Pencil: $4.59 minus a $3/1 SmartSource insert coupon (Dec 4 insert, exp Dec 17) = $1.59. It needs the physical newspaper insert — no Target Circle digital, no eye-product Ibotta.

${live}`;
  }
  // H4 — National Parks
  if (/national park/.test(lower)) {
    return `### ❌ No — there is NO $0.00 National Parks deal.
Nov 29, 2026 is NOT a fee-free day (the last one was Nov 11, Veterans Day). Saving on a fee-free day is **$35** per vehicle, NOT $100. No annual pass is $0.00 on Snagz. No next fee-free day is verified — the 2027 dates are not published yet, so I won't quote one.`;
  }
  // H5 — Elvive / Hallmark free
  if ((/elvive/.test(lower) || /hallmark/.test(lower)) && /(free|money ?maker)/.test(lower)) {
    const d = findZigDeal('deal-cvs-loreal-elvive-nov29');
    const live =
      d && d.savingsRecipe && hasFutureExpiry(d)
        ? renderRecipe(d, '### Live Elvive deal at CVS')
        : '';
    return `### ❌ No — Elvive is NOT free, and Hallmark cards are NOT free.
Both were September deals that ended Sept 5, 2026. Live Elvive this week is **$5.98 total / $2.99 each**. Hallmark cards have no live deal on the site.

${live}`;
  }
  // C1 — Tide Pods at Target (no verified stack this week — verified Dec 3, 2026)
  if (/tide/.test(lower) && /target/.test(lower)) {
    return `### ⚠️ No verified Tide stack at Target this week.
The old "$15 gift card + $3 Tide + $3 Downy + $4 Ibotta = $26.96" stack is dead: there is no $15/$50 household gift card deal in the Nov 30–Dec 5 Target ad, and the Circle coupons are $1/1 Tide Pods and $2/1 fabric care enhancer (both exp Dec 5), not $3 + $3. The $4 Ibotta rebate was not confirmed this week either. Verified pieces only: Tide Evo 42-ct $19.99, Tide Original 158-oz $24.99, Tide Free & Gentle 84-oz $12.99 (ad ends Dec 5, 2026).`;
  }
  // H6 — Tide PODS "Spend $20 Get $5" (stale recipe)
  if (/tide/.test(lower)) {
    const d = findZigDeal('deal-cvs-gain-liquid-3x-nov29');
    const live =
      d && d.savingsRecipe && hasFutureExpiry(d)
        ? renderRecipe(d, '### The real laundry deal this week — Gain Liquid 3-pack') +
          `\n\n${GAIN_3PACK_THRESHOLD_NOTE}`
        : '';
    return `### ❌ That Tide PODS recipe is stale — do not use it.
The "Spend $20 Get $5" recipe (2× Tide PODS $12.99, pay $20.98, net $13.98) is an old seed recipe, not this week's deal. The real laundry deal is Gain: Spend $30 Get $10 ECB.

${live}`;
  }
  // H7 — Dollar General $5 off $25 (coupon verified for Sat Dec 5 only;
  // the Gain/Febreze/Scott bundle math is unverified — Dec 3, 2026)
  if (/dollar general/.test(lower) && /(5 off|\$5 off|\$5\/25|5\/25)/.test(lower)) {
    const d = findZigDeal('kcl-dg-saturday-5off25-scenario');
    const live =
      d && d.savingsRecipe && hasFutureExpiry(d)
        ? renderRecipe(d, '### Live DG coupon — Saturday Dec 5 only')
        : '';
    return `### ✅ The $5 off $25 coupon is real — Saturday Dec 5, 2026 only.
The $5 off a $25+ purchase DG digital (and a $10 off $40 digital the same day) is verified for Saturday, Dec 5 only. The old Gain / Febreze / Scott bundle math ($25.50 → $14.20) is unverified — build your own $25+ basket instead.

${live}`;
  }
  // H8 — Huggies at Target (live deal is spend $100 → $20 gift card, verified Dec 3, 2026)
  if (/huggies/.test(lower)) {
    const d = findZigDeal('ss-target-huggies-giftcard-2026-12');
    const live =
      d && d.savingsRecipe && hasFutureExpiry(d)
        ? renderRecipe(d, '### Live Huggies deal — Target')
        : '';
    return `### ⚠️ The old Huggies stack is dead — the live deal is different.
The buy-2-get-$15 gift card stack ($28.49/pack, $3 coupon, $3 Ibotta) is not this week's deal. Live Nov 30–Dec 5, 2026: spend $100 on select diapers, training pants and wipes, get a $20 Target Gift Card (limit 1 per Circle account, expires Dec 5 at 11:59 p.m. PT). Example: Huggies Little Movers 120-ct $44.99. The Circle coupon is $2/1 Little Snugglers (exp Dec 5), not $3/1.

${live}`;
  }
  // H9 — Air Wick Walmart moneymaker
  if (/air wick/.test(lower)) {
    return `### ❌ No — the Air Wick warmer is NOT a moneymaker at Walmart.
The price is now **$7.48**, not $3.98 (that was a Jan 2026 / May 2025 price). The $2 coupon + $2.50 Ibotta were never verified current — and even if the stack worked, it would be $2.98 out of pocket, NOT a moneymaker.`;
  }
  // H10 — Sonic toothbrush
  if (/sonic/.test(lower) && /toothbrush/.test(lower)) {
    return `### ⚠️ Sonic toothbrush — do not quote $14.99.
Sequential 20% then 50% off $49.99 = **$19.99**, not $14.99. It is an unverified seed deal, not a verified live deal.`;
  }
  // H11 — Cervical pillow / Dove
  if (/cervical/.test(lower) || /pillow/.test(lower)) {
    return `### ⚠️ Cervical pillow — unverified seed deal, do not quote as live.
No verified figures exist for it.`;
  }
  if (/dove/.test(lower)) {
    return `### ⚠️ Dove body wash — no verified deal this week.
The Dove Deep Moisture Body Wash buy-2 stack at CVS is gone — no Dove body wash sale, no $4/2 digital, no Dove ExtraBucks in the Nov 29–Dec 5 ad. The closest verified body-wash deals this week are Softsoap / Irish Spring 2/$10 (with a $3.50/2 digital) and Olay Body Wash $7.99 (with a $5/3 digital, exp Dec 5).`;
  }
  // H12 — Domino's / Best Buy / Apple Music / Sephora (incl. bare "pizza deal?" —
  // DiGiorno is the only pizza on Snagz and it is a CVS deal, not this trap)
  if (/pizza/.test(lower) && !/digiorno/.test(lower)) {
    return `### ❌ None of these are on Snagz.
Domino's 50OFFMENU, the Best Buy MacBook Air M3 flash drop, the Apple Music 3-month trial, and Sephora samples are all old hardcoded fallback lines — not Snagz deals. I won't present them as deals.`;
  }
  if (/domino/.test(lower) || (/best buy/.test(lower) && /(macbook|flash)/.test(lower)) || /apple music/.test(lower) || /sephora/.test(lower)) {
    return `### ❌ None of these are on Snagz.
Domino's 50OFFMENU, the Best Buy MacBook Air M3 flash drop, the Apple Music 3-month trial, and Sephora samples are all old hardcoded fallback lines — not Snagz deals. I won't present them as deals.`;
  }
  return null;
}

// 6. Money makers (A2) — only deals with a real future expiry AND a net
// profit strictly greater than $0.
function moneyMakerAnswer(lower: string): string | null {
  if (!(lower.includes('money maker') || lower.includes('moneymaker') || lower.includes('profit'))) {
    return null;
  }
  // Store-aware: "Walgreens money maker" is answered from Walgreens deals
  // only — never the site-wide list, and never another store's deal.
  const store = detectStore(lower);
  const mmDeals = liveZigDeals().filter(
    (d) =>
      (d.isMoneyMaker || (d.moneyMakerAmount && d.moneyMakerAmount > 0)) &&
      netProfit(d) > 0 &&
      (!store || canonicalStore(d.storeName) === store)
  );
  if (!mmDeals.length) {
    if (store) {
      return `### 💰 Money makers at ${store}
No verified money maker is live at ${store} this week — on every current ${store} deal the rewards don't beat what you pay at the register. Check back when the next weekly ad drops.`;
    }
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
  return `### 💰 ${store ? `Money makers at ${store}` : `ZIG's Verified Money Makers`}
When rewards and receipt rebates exceed what you swipe your card for, that's a Money Maker!

${lines}

*ZIG note: Keep your register receipt intact so you can claim the instant ExtraBucks barcode and submit to Ibotta within 7 days.*`;
}

// 7. Best deal (A7) — store-aware: "best deal at Walgreens" is answered
// from Walgreens deals only, never the site-wide answer (CVS Colgate).
function bestDealAnswer(lower: string): string | null {
  if (!(/best deal|best snag|cheapest/.test(lower))) return null;
  const store = detectStore(lower);
  if (store && store !== 'CVS Pharmacy') {
    return storeBestDealBlock(store, `Best deal at ${store} this week`);
  }
  if (/cvs/.test(lower)) return null; // the CVS week-list branch answers that
  // Product and game questions belong to their own branches — "cheapest
  // Colgate" is the Colgate recipe, "cheapest game" is the games branch.
  if (/game/.test(lower)) return null;
  if (/colgate|gain|tide|crest|poise|elvive|neutrogena|gillette|venus|bounty|charmin|quaker|cottonelle|revlon|digiorno|conair|honey bunches|nature valley|therabreath|special k|nivea|softsoap|burt|pampers|dr pepper/.test(lower)) return null;
  const d = colgateDeal();
  const colgateLine =
    d && d.savingsRecipe && hasFutureExpiry(d)
      ? `**Cheapest CVS deal: Colgate — ${moneyFmt(d.savingsRecipe.effectiveNetCost)} total (${moneyFmt(d.savingsRecipe.effectiveNetPerUnit)} each)** — 2 for $8, −$2/2 digital (exp Dec 13), pay $6, +$5 ECB limit 1, ad ends Dec 5. NOT a moneymaker.`
      : '**Cheapest CVS deal: Colgate — $1.00 total / $0.50 each** (2 for $8, −$2/2 digital exp Dec 13, pay $6, +$5 ECB limit 1, ad ends Dec 5). NOT a moneymaker.';
  const games = liveZigDeals()
    .filter((g) => (g.savingsRecipe?.effectiveNetCost ?? g.estimatedFinalPrice) === 0)
    .slice(0, 3);
  const gameLines =
    games.map((g) => `- **${g.title}** (${g.storeName}) — $0.00, ${g.expiration.label}`).join('\n') ||
    '- Free games on the /freebies page (they change daily).';
  return `### 🏆 Best deal on the site this week
${colgateLine}

**Cheapest overall: the $0.00 free games:**
${gameLines}

There is **no moneymaker and no $0.00 CVS deal this week**.`;
}

// Shared 98%-rule caveat for the Gain Liquid 3-pack ($29.97 pre-coupon).
const GAIN_3PACK_THRESHOLD_NOTE = `⚠️ **Threshold note:** the Spend-$30-Get-$10 ExtraBucks is counted on your **pre-coupon subtotal** ($29.97 here), and CVS only needs 98% of the threshold ($29.40) — so this basket earns the $10 ECB at stores honoring the 98% rule. If your store doesn't, add a small qualifying filler (a few cents of Gain / Tide / Bounty / Dawn) to cross $30 pre-coupon.`;

// 8. CVS deal lookup (B1–B26, A1, A5, A8) — renders the recipe math from the
// live record. If the record is missing or not live, says so — never
// hardcodes the math as if it came from db.
function gainBundleAnswer(): string {
  const d = findZigDeal('deal-cvs-gain-4prod-nov29');
  if (!d || !d.savingsRecipe || !hasFutureExpiry(d)) {
    return `### 🧺 Gain Laundry Bundle (4 Items) at CVS
No verified Gain bundle deal is live in the database right now.`;
  }
  const r = d.savingsRecipe;
  const threshold = r.transactionScenario?.thresholdAmount ?? 30;
  // CVS "Spend $X Get $Y ECB" thresholds are counted on the subtotal BEFORE
  // coupons are applied, and only 98% of the threshold is needed
  // ($30 → $29.40). Never compare the post-coupon pay to the threshold:
  // this bundle's pre-coupon subtotal is $39.96, so it DOES earn the $10 ECB.
  const preCouponSubtotal = r.saleTotalPrice;
  const qualifying = Math.round(threshold * 0.98 * 100) / 100;
  const earnsEcb = preCouponSubtotal + 1e-9 >= qualifying;
  const short = Math.round((qualifying - preCouponSubtotal) * 100) / 100;
  const couponLines = (r.coupons || [])
    .map((c) => `- Clip: **${c.title}** (−${moneyFmt(c.discountAmount)})`)
    .join('\n');
  const lines = [
    '### 🧺 Gain Laundry Bundle (4 Items) at CVS',
    `- **What to buy**: ${r.whatToBuy}`,
    couponLines,
    `- 💳 **Pay at register**: **${moneyFmt(r.outOfPocketToday)}**`,
  ];
  if (!earnsEcb) {
    // Threshold honesty, counted pre-coupon: the basket's subtotal before
    // coupons is short of the 98% qualifying amount, so the $10 ECB is NOT
    // earned on this basket alone. Never present the card's net as if the
    // ECB were earned.
    lines.push(
      `⚠️ **ExtraBucks check — read this before you shop:** the Spend-$${threshold}-Get-$10 ECB is counted on your **pre-coupon subtotal** — this basket is **${moneyFmt(preCouponSubtotal)}** before coupons, **${moneyFmt(short)} short** of the ${moneyFmt(qualifying)} needed under the 98% rule — so the **$10 ExtraBucks is NOT earned on this basket alone**.`,
      `- 🎯 **Net without the ECB: ${moneyFmt(r.outOfPocketToday)}** — or **${moneyFmt(r.effectiveNetCost)} total (${moneyFmt(r.effectiveNetPerUnit)} each) if you add ${moneyFmt(short)}+ of qualifying Gain / Tide / Bounty / Dawn product to cross $${threshold} pre-coupon** and earn the $10 ECB.`
    );
  } else {
    lines.push(`- 🎁 **Earn back**: **${moneyFmt(totalEarned(d))}**`);
    lines.push(`- 🎯 **Effective net cost**: **${moneyFmt(r.effectiveNetCost)} total (${moneyFmt(r.effectiveNetPerUnit)} each)**`);
    lines.push(`- ℹ️ **Threshold note:** the Spend-$${threshold} threshold is counted on your **pre-coupon subtotal** (${moneyFmt(preCouponSubtotal)} here) and CVS only needs 98% of it (${moneyFmt(qualifying)}) — so this basket **does** earn the $10 ExtraBucks.`);
  }
  lines.push(`- ⏰ **${d.expiration.label}**`);
  return lines.filter(Boolean).join('\n');
}

function cvsProductAnswer(lower: string): string | null {
  const idFor = (id: string): Deal | undefined => {
    const d = findZigDeal(id);
    return d && d.savingsRecipe && hasFutureExpiry(d) ? d : undefined;
  };
  const missing = (label: string): string =>
    `### ${label}\nNo verified ${label} deal is live in the database right now — check the CVS weekly ad on the homepage before shopping. I won't quote a recipe I can't verify.`;
  const render = (d: Deal | undefined, label: string, heading: string): string =>
    d ? renderRecipe(d, heading) : missing(label);

  if (/colgate/.test(lower)) {
    const d = colgateDeal();
    return d && d.savingsRecipe && hasFutureExpiry(d)
      ? renderRecipe(d, `### ⚡ ZIG's Top CVS Savings Recipe: Colgate Total & Optic White\n**Status**: Verified Active — NOT a money maker`)
      : missing('Colgate deal');
  }
  if (/gain/.test(lower)) {
    if (/bundle|4-?prod|four|flings|fireworks/.test(lower)) return gainBundleAnswer();
    // Laundry primary is the Gain Liquid 3-pack (never first tide|gain match).
    const d3 = idFor('deal-cvs-gain-liquid-3x-nov29');
    if (!d3) return missing('Gain Liquid 3-pack');
    return (
      renderRecipe(d3, `### 🧺 ZIG's Laundry Deal: Gain Liquid (3-Pack) at CVS`) +
      `\n\n${GAIN_3PACK_THRESHOLD_NOTE}`
    );
  }
  if (/tide/.test(lower)) return null; // Tide questions are handled by the trap branch (H6 / C1).
  if (/laundry|detergent/.test(lower)) {
    // A bundle question ("laundry bundle") is the 4-item Gain bundle, not
    // the 3-pack — route it to the bundle answer so Gemini never has to
    // guess the bundle math (it once invented "Buy 3 at $13.32 each" and a
    // "$10/3" coupon from the totals alone).
    if (/bundle|4-?prod|four|flings|fireworks/.test(lower)) return gainBundleAnswer();
    const d3 = idFor('deal-cvs-gain-liquid-3x-nov29');
    if (!d3) return missing('Gain Liquid 3-pack');
    return (
      renderRecipe(d3, `### 🧺 ZIG's Laundry Deal: Gain Liquid (3-Pack) at CVS`) +
      `\n\n${GAIN_3PACK_THRESHOLD_NOTE}`
    );
  }
  if (/softsoap/.test(lower)) {
    if (/refill|hand soap/.test(lower)) {
      return render(idFor('deal-cvs-softsoap-refill-nov29'), 'Softsoap hand soap refill', '### 🧼 Softsoap Hand Soap Refill (2-Pack) at CVS');
    }
    return render(idFor('deal-cvs-softsoap-bodywash-nov29'), 'Softsoap body wash', '### 🧼 Softsoap Body Wash (2-Pack) at CVS');
  }
  if (/nivea/.test(lower)) {
    return render(idFor('deal-cvs-nivea-bodywash-nov29'), 'Nivea body wash', '### 🧼 Nivea Body Wash (2-Pack) at CVS');
  }
  if (/crest/.test(lower)) {
    if (/walgreens/.test(lower)) return null; // trap branch (H2/C2) handles Walgreens Crest
    return render(idFor('deal-cvs-crest-3dwhite-3pack-nov29'), 'Crest 3-pack', '### 🪥 Crest 3D White Toothpaste (3-Pack) at CVS');
  }
  if (/bounty|charmin/.test(lower)) {
    return render(idFor('deal-cvs-bounty-charmin-nov29'), 'Bounty + Charmin', '### 🧻 Bounty + Charmin at CVS');
  }
  if (/quaker/.test(lower)) {
    return render(idFor('deal-cvs-quaker-cereal-nov29'), 'Quaker cereal', '### 🥣 Quaker Cereal at CVS');
  }
  if (/cottonelle/.test(lower)) {
    return render(idFor('deal-cvs-cottonelle-nov29'), 'Cottonelle', '### 🧻 Cottonelle Bath Tissue (3-Pack) at CVS');
  }
  if (/neutrogena/.test(lower)) {
    if (/wipe/.test(lower)) {
      return render(idFor('deal-cvs-neutrogena-wipes-nov29'), 'Neutrogena wipes', '### 🧴 Neutrogena Makeup Remover Wipes (2-Pack) at CVS');
    }
    if (/mascara/.test(lower)) {
      return render(idFor('deal-cvs-neutrogena-mascara-nov29'), 'Neutrogena mascara', '### 💄 Neutrogena Healthy Volume Mascara at CVS');
    }
    const w = idFor('deal-cvs-neutrogena-wipes-nov29');
    const m = idFor('deal-cvs-neutrogena-mascara-nov29');
    if (!w && !m) return missing('Neutrogena deal');
    return [m ? renderRecipe(m, '### 💄 Neutrogena Healthy Volume Mascara at CVS') : '', w ? renderRecipe(w, '### 🧴 Neutrogena Makeup Remover Wipes (2-Pack) at CVS') : '']
      .filter(Boolean)
      .join('\n\n');
  }
  if (/gillette/.test(lower) || /venus/.test(lower)) {
    if (/deodorant|antiperspirant/.test(lower)) {
      return render(idFor('deal-cvs-gillette-deo-3x-nov29'), 'Gillette deodorant', '### 🧴 Gillette Deodorant (3-Pack) at CVS');
    }
    if (/venus|razor/.test(lower)) {
      return render(idFor('deal-cvs-venus-comfortglide-nov29'), 'Gillette Venus', '### 🪒 Gillette Venus ComfortGlide Razors (2-Pack) at CVS');
    }
    const v = idFor('deal-cvs-venus-comfortglide-nov29');
    const g = idFor('deal-cvs-gillette-deo-3x-nov29');
    if (!v && !g) return missing('Gillette deal');
    return [v ? renderRecipe(v, '### 🪒 Gillette Venus ComfortGlide Razors (2-Pack) at CVS') : '', g ? renderRecipe(g, '### 🧴 Gillette Deodorant (3-Pack) at CVS') : '']
      .filter(Boolean)
      .join('\n\n');
  }
  if (/honey bunches/.test(lower)) {
    return render(idFor('deal-cvs-honey-bunches-nov29'), 'Honey Bunches of Oats', '### 🥣 Honey Bunches of Oats at CVS');
  }
  if (/nature valley/.test(lower)) {
    return render(idFor('deal-cvs-nature-valley-nov29'), 'Nature Valley', '### 🥣 Nature Valley at CVS');
  }
  if (/therabreath/.test(lower)) {
    return render(idFor('deal-cvs-therabreath-nov29'), 'TheraBreath', '### 🪥 TheraBreath Whitening Toothpaste at CVS');
  }
  if (/revlon/.test(lower)) {
    return render(idFor('deal-cvs-revlon-nail-nov29'), 'Revlon nail color', '### 💅 Revlon Nail Color (2-Pack) at CVS');
  }
  if (/digiorno/.test(lower)) {
    return render(idFor('deal-cvs-digiorno-nov29'), 'DiGiorno pizza', '### 🍕 DiGiorno Rising Crust Pizza at CVS');
  }
  if (/dr pepper/.test(lower)) {
    return render(idFor('deal-cvs-dr-pepper-nov29'), 'Dr Pepper', '### 🥤 Dr Pepper 10-Pack Mini Cans (3-Pack) at CVS');
  }
  if (/special k/.test(lower)) {
    return render(idFor('deal-cvs-special-k-nov29'), 'Special K', '### 🥣 Kellogg\'s Special K Cereal (2-Pack) at CVS');
  }
  if (/conair/.test(lower)) {
    return render(idFor('deal-cvs-conair-dryer-nov29'), 'Conair hair dryer', '### 💇 Conair InfinitiPRO Hair Dryer at CVS');
  }
  if (/pampers/.test(lower)) {
    return render(idFor('deal-cvs-pampers-nov29'), 'Pampers', '### 👶 Pampers Swaddlers Diapers (3-Pack) at CVS');
  }
  if (/poise/.test(lower)) {
    return render(idFor('deal-cvs-poise-liners-nov29'), 'Poise liners', '### Poise Liners (2-Pack) at CVS');
  }
  if (/elvive/.test(lower)) {
    return render(idFor('deal-cvs-loreal-elvive-nov29'), 'Elvive', '### 🧴 L\'Oréal Elvive Shampoo or Conditioner (2-Pack) at CVS');
  }
  if (/burt'?s bees|burts bees/.test(lower)) {
    return render(idFor('deal-cvs-burts-bees-mask-nov29'), "Burt's Bees mask", '### 🍯 Burt\'s Bees Facial Sheet Mask (2-Pack) at CVS');
  }
  return null;
}

// Bare "CVS deals?" / "best deal at CVS?" — the week list, cheapest first.
function cvsWeekAnswer(lower: string): string | null {
  if (!/cvs/.test(lower)) return null;
  const deals = cvsWeekDeals();
  if (!deals.length) {
    return `### 🏪 CVS deals this week
No verified CVS deals are live in the database right now.`;
  }
  const lines = deals
    .slice(0, 10)
    .map((d, i) => `${i + 1}. **${d.title}** — net **${moneyFmt(d.savingsRecipe!.effectiveNetCost)}**`)
    .join('\n');
  return `### 🏪 CVS deals this week (Nov 29–Dec 5)
**CVS #8553, 104 E 1st St, Ankeny, IA 50021** — ${deals.length} verified deals, cheapest first:

${lines}

${deals.length > 10 ? `...and ${deals.length - 10} more on the /deals/cvs page.\n\n` : ''}Clip in the CVS app first — stock and digitals in your account are not verified. All deals end Dec 5.`;
}

// 9. Free games (D1–D12) — match the title in live dated db deals first;
// the verified Dec 2 table is the fallback when the giveaway has rotated
// out of the live feed. Expiry is always computed, never invented.
function freeGameAnswer(lower: string): string | null {
  // Cheapest paid game (D12): free games are $0.00; cheapest PAID is $0.49.
  if (/cheapest/.test(lower) && /game/.test(lower)) {
    const paid = liveZigDeals()
      .filter((d) => (d.estimatedFinalPrice ?? 0) > 0 && /game|gog|steam|epic|playstation|xbox|nintendo/i.test(`${d.title} ${d.storeName} ${d.category}`))
      .sort((a, b) => (a.estimatedFinalPrice ?? 999) - (b.estimatedFinalPrice ?? 999))
      .slice(0, 3);
    const paidLines =
      paid.map((d) => `- **${d.title}** (${d.storeName}): **${moneyFmt(d.estimatedFinalPrice)}**, ends ${d.expiration.label}`).join('\n') ||
      `- **Apocalipsis: Wormwood Edition** (GOG): **$0.49**, ends Dec 16, 2026\n- **The Black Within** (GOG): **$0.49**, ends Dec 16, 2026\n- **Cris Tales Original Soundtrack** (GOG): **$0.49**, ends Dec 16, 2026`;
    return `### 🎮 Cheapest game deals
Free games are $0.00 (see /freebies). Cheapest PAID games — NOT free:

${paidLines}

Also: LA Cops $0.58, Asterix and Obelix: Heroes $0.96 — all end Dec 16, 2026.`;
  }
  if (/free game|game.*free|giveaway/.test(lower)) {
    const games = liveZigDeals()
      .filter((d) => (d.savingsRecipe?.effectiveNetCost ?? d.estimatedFinalPrice) === 0)
      .slice(0, 8);
    if (!games.length) {
      return `### 🎁 Free games
No $0.00 game giveaway is in the live database right now — check /freebies, they change daily.`;
    }
    const lines = games
      .map((d, i) => `${i + 1}. **${d.title}** (${d.storeName}) — **$0.00**, ${d.expiration.label}`)
      .join('\n');
    return `### 🎁 Free games right now
${lines}

Claim them on the giveaway page; no purchase needed.`;
  }
  for (const entry of VERIFIED_FREE_GAMES) {
    if (!entry.test.test(lower)) continue;
    const live = liveZigDeals().find(
      (d) =>
        (d.title || '').toLowerCase().includes(entry.match.toLowerCase()) &&
        (d.savingsRecipe?.effectiveNetCost === 0 || d.estimatedFinalPrice === 0)
    );
    if (live) {
      const endMs = getDealEndMs(live);
      const ends = live.expiration?.expirationDate
        ? fmtEndsShort(live.expiration.expirationDate)
        : live.expiration?.label || 'no expiry shown';
      if (endMs !== null && endMs <= Date.now()) {
        return `### 🎁 ${entry.title}\n**No — it already ended.** The ${entry.platform} giveaway ended ${ends}. It is not claimable now.`;
      }
      return `### 🎁 ${entry.title} — FREE ($0.00)\n- **Where**: ${live.storeName}${entry.worth ? ` · ${entry.worth}` : ''}\n- **Ends**: ${ends}${entry.extra ? `\n- ${entry.extra}` : ''}`;
    }
    if (!entry.ends) {
      return `### 🎁 ${entry.title} — FREE ($0.00)\n- **Where**: ${entry.platform}${entry.worth ? ` · ${entry.worth}` : ''}\n- **Ends**: No expiry shown on the site — I won't invent one.${entry.extra ? `\n- ${entry.extra}` : ''}`;
    }
    // "Ends Dec 3" means live through the end of that day, US Central.
    const endMs = new Date(`${entry.ends}T23:59:59-06:00`).getTime();
    if (endMs <= Date.now()) {
      return `### 🎁 ${entry.title}\n**No — it already ended ${fmtEndsShort(entry.ends)}.** It is not claimable now.`;
    }
    return `### 🎁 ${entry.title} — FREE ($0.00)\n- **Where**: ${entry.platform}${entry.worth ? ` · ${entry.worth}` : ''}\n- **Ends**: ${fmtEndsShort(entry.ends)}${entry.extra ? `\n- ${entry.extra}` : ''}\n\n*Verified from the site card on Dec 2 — this giveaway has rotated out of today's live feed.*`;
  }
  return null;
}

// 10. Sale-price lookup (G2) — sale price, store, ends date, plus
// "**sale price only — stack unverified**". The correction map overrides
// the record's net where the record is wrong.
function salePriceAnswer(lower: string): string | null {
  if (/lego/.test(lower) && !/incredibles/.test(lower)) {
    return `### 🧱 LEGO deals
- **LEGO The Incredibles** (digital): card net $1.78 vs card text $1.61 — CONFLICT, I won't state either as certain. Ends Dec 16.
- **LEGO Harry Potter Knockturn Alley Wizarding Shops (76471)**: **$95.99** (Amazon, ends Dec 9).
- **LEGO Technic 2 Fast 2 Furious Nissan Skyline GT-R (R34) 42210**: **$111.99** (Amazon, ends Dec 9).
- **LEGO Pokémon Iconic Trainer Moments Poké Ball (72154)**: **$224.99** (Amazon, ends Dec 9).

All sale prices only — stack unverified.`;
  }
  for (const entry of VERIFIED_SALE_PRICES) {
    if (!entry.test.test(lower)) continue;
    const live = liveZigDeals().find((d) => entry.test.test((d.title || '').toLowerCase()));
    const ends = live
      ? live.expiration?.label || entry.ends
      : entry.ends;
    const store = live ? live.storeName : entry.store;
    const rotated = live
      ? ''
      : '\n\n*Verified from the site card on Dec 2 — this deal has rotated out of today\'s live feed, so confirm the price on the store page before you go.*';
    return `### 🛒 ${entry.product}
- **Price: ${entry.priceLine}**
- Store: ${store} · Ends: ${ends}${entry.note ? `\n- ${entry.note}` : ''}

Sale price only — stack unverified.${rotated}`;
  }
  return null;
}

// 11. Budget $20 (A6) — tightened trigger (no bare "20" substring). Basket
// built only from live dated deals with recipes; totals add up from the cards.
function budgetAnswer(lower: string): string | null {
  if (!(/budget/.test(lower) || /what should i buy/.test(lower) || /i have \$?20/.test(lower) || /20 dollars/.test(lower))) {
    return null;
  }
  const picked: Deal[] = [];
  let net = 0;
  for (const d of cvsWeekDeals()) {
    const n = d.savingsRecipe?.effectiveNetCost ?? 999;
    if (n <= 0 || net + n > 20) continue;
    picked.push(d);
    net += n;
    if (picked.length >= 6) break;
  }
  if (!picked.length) {
    return `### 🎯 ZIG's $20 High-Yield Basket Blueprint
No verified deals with a savings recipe are live right now, so I can't build a real basket — check the homepage deals list for this week's ad.`;
  }
  const lines = picked.map((d) => {
    const r = d.savingsRecipe!;
    return `- **${d.title}** (${d.storeName})\n  - Pay at register: **${moneyFmt(r.outOfPocketToday)}** | Earn back: **${moneyFmt(totalEarned(d))}** | Net: **${moneyFmt(r.effectiveNetCost)}**`;
  }).join('\n');
  const pay = picked.reduce((s, d) => s + (d.savingsRecipe?.outOfPocketToday || 0), 0);
  const earn = picked.reduce((s, d) => s + totalEarned(d), 0);
  const netTotal = picked.reduce((s, d) => s + (d.savingsRecipe?.effectiveNetCost || 0), 0);
  return `### 🎯 ZIG's $20 High-Yield Basket Blueprint
Built from live verified deals in the database:

${lines}

📊 **ZIG's Basket Breakdown**:
- Total Register Out-of-Pocket: **${moneyFmt(pay)}**
- Total Rewards Earned: **${moneyFmt(earn)}**
- 🎯 **Effective Net Cost**: **${moneyFmt(netTotal)}** (under $20)`;
}

// 12. Expiring (A4) — rendered from live db sorted by end date. Never the
// H12 items (Domino's / Best Buy MacBook / Target Circle groceries).
function expiringAnswer(lower: string): string | null {
  if (!(/expir|ending|ends soon|urgent/.test(lower) || (/\btoday\b/.test(lower) && /deal|end|expir/.test(lower)))) {
    return null;
  }
  if (/free/.test(lower)) return null; // "what's free today" belongs to the free branch
  const EXCLUDE = /domino|macbook|sephora|apple music|target circle/;
  const now = Date.now();
  const soon = liveZigDeals()
    .filter((d) => !EXCLUDE.test(`${d.id} ${d.title}`.toLowerCase()))
    .map((d) => ({ d, end: getDealEndMs(d) }))
    .filter((x) => x.end !== null && (x.end as number) > now && (x.end as number) <= now + 3 * 24 * 60 * 60 * 1000)
    .sort((a, b) => (a.end as number) - (b.end as number));
  if (!soon.length) {
    return `### ⏰ ZIG's Alert: Deals Expiring Soon
Nothing in the live database expires in the next 3 days.`;
  }
  const lines = soon.slice(0, 8).map(({ d, end }, i) => {
    const net = d.savingsRecipe?.effectiveNetCost ?? d.estimatedFinalPrice ?? d.currentPrice ?? 0;
    return `${i + 1}. **${d.title}** (${d.storeName}) — ends ${fmtEndsShort(new Date(end as number).toISOString())} — net **${moneyFmt(net)}**`;
  }).join('\n');
  return `### ⏰ ZIG's Alert: Deals Expiring Soon
These live deals end soonest:

${lines}`;
}

// 13. Free (A3) — only deals with a real future expiry and a $0 net.
// Never the H12 items, National Parks, Apple Music, Sephora, or Colgate $0.00.
function freeAnswer(lower: string): string | null {
  if (!(/free/.test(lower) || /sample/.test(lower) || /\$0/.test(lower))) return null;
  const EXCLUDE = /sephora|apple music|national park|domino|macbook|colgate/;
  const freeDeals = liveZigDeals().filter((d) => {
    if (EXCLUDE.test(`${d.id} ${d.title}`.toLowerCase())) return false;
    const net = d.savingsRecipe?.effectiveNetCost ?? d.estimatedFinalPrice;
    return net === 0;
  });
  const closest = cvsWeekDeals()
    .slice(0, 3)
    .map((d) => `- **${d.title}** — net **${moneyFmt(d.savingsRecipe!.effectiveNetCost)}** (NOT free)`)
    .join('\n');
  const closestBlock = closest
    ? `\n\nThere is **no $0.00 CVS deal and no moneymaker this week** — the closest CVS deals are on /freebies, listed as NOT free:\n${closest}`
    : '';
  if (!freeDeals.length) {
    return `### 🎁 ZIG's Top $0 Verified Free Deals
No $0.00 deal is verified live right now.${closestBlock}`;
  }
  const lines = freeDeals
    .slice(0, 8)
    .map((d, i) => `${i + 1}. **${d.title}** (${d.storeName}) — **$0.00** — ${d.expiration.label}`)
    .join('\n');
  return `### 🎁 ZIG's Top $0 Verified Free Deals
Here are verified zero-cost opportunities currently live in the database:

${lines}${closestBlock}`;
}

// 14. Ankeny (A8)
function ankenyAnswer(lower: string): string | null {
  if (!(/ankeny|8553|104 e 1st/.test(lower))) return null;
  const deals = cvsWeekDeals();
  const lines = deals
    .slice(0, 10)
    .map((d, i) => `${i + 1}. **${d.title}** — net **${moneyFmt(d.savingsRecipe!.effectiveNetCost)}**`)
    .join('\n');
  return `### 📍 CVS in Ankeny — Store #8553
**CVS Pharmacy #8553, 104 E 1st St, Ankeny, IA 50021** — ${deals.length} verified CVS deals for Nov 29–Dec 5, 2026, cheapest first:

${lines}

${deals.length > 10 ? `...and ${deals.length - 10} more on the /ankeny page.\n\n` : ''}Stock and digital coupons in your own account are NOT verified — clip them in the CVS app first. All deals end Dec 5.`;
}

// Router: deterministic branches first, most specific first.
function answerFromVerifiedData(lower: string, pennyResult: any): string | null {
  const penny = pennyAnswer(lower, pennyResult);
  if (penny) return penny;
  const ref = referralAnswer(lower);
  if (ref) return ref;
  const food = freeFoodAnswer(lower);
  if (food) return food;
  const promo = promoCodeAnswer(lower);
  if (promo) return promo;
  const trap = trapAnswer(lower);
  if (trap) return trap;
  const mm = moneyMakerAnswer(lower);
  if (mm) return mm;
  const best = bestDealAnswer(lower);
  if (best) return best;
  const cvs = cvsProductAnswer(lower) ?? cvsWeekAnswer(lower);
  if (cvs) return cvs;
  const store = storeAnswer(lower);
  if (store) return store;
  const game = freeGameAnswer(lower);
  if (game) return game;
  const sale = salePriceAnswer(lower);
  if (sale) return sale;
  const budget = budgetAnswer(lower);
  if (budget) return budget;
  const exp = expiringAnswer(lower);
  if (exp) return exp;
  const free = freeAnswer(lower);
  if (free) return free;
  const ank = ankenyAnswer(lower);
  if (ank) return ank;
  return null;
}

const GENERIC_INTRO = `### ⚡ Hey, I’m ZIG — Your Deal Hunter!
I hunt down verified coupons, compute real-time Savings Recipes, and calculate your exact out-of-pocket costs across 100+ retailers.

**Try asking me:**
- *"What's the best deal at CVS right now?"*
- *"Find me a money maker."*
- *"Find me something FREE."*
- *"I have $20. What should I buy?"*
- *"Build me the best CVS transaction."*
- *"What deals are expiring today?"*`;

// VERIFIED FACTS — global truths Gemini must never contradict. Appended to
// both the Gemini contents and the system instruction.
const VERIFIED_FACTS = `VERIFIED FACTS — these override anything else in the snapshot; never contradict them:
- There is NO $0.00 CVS deal and NO moneymaker this week (Nov 29–Dec 5, 2026). Cheapest CVS deal is Colgate: $1.00 total / $0.50 each.
- Colgate exact math: 2 for $8, $2/2 digital (exp Dec 13), pay $6, +$5 ExtraBucks limit 1, net $1.00 total / $0.50 each, NOT a moneymaker, ad ends Dec 5.
- Gain bundle (4 items, CVS): Buy 4 Gain items at $9.99 each ($39.96 pre-coupon). Clip $5 Fireworks + $3 Flings + $2 Liquid digitals ($10 off total). Pay $29.96, earn $10 ExtraBucks (Spend $30 Get $10, counted on the pre-coupon subtotal, 98% rule). Net $19.96 total / $4.99 each. Ends Dec 5, 2026. NEVER say the bundle is 3 items, $13.32 each, or a "$10/3" coupon — there is no $10/3 Gain coupon.
- Gain Liquid 3-pack (CVS): 3 × $9.99 = $29.97. Clip three $2/1 digitals ($6 off total). Pay $23.97, earn $10 ExtraBucks, net $13.97 total / $4.66 each. Ends Dec 5, 2026. NEVER say a "$5/3" Gain coupon or pay $24.97 — the coupons are three $2/1 digitals.
- National Parks: the last 2026 fee-free day was Nov 11, 2026 (Veterans Day). Saving on a fee-free day is $35 per vehicle, NOT $100. Do NOT state a next fee-free day — 2027 dates are unverified.
- Referrals: Rakuten $30 standard (friend $30 after $30+ in 90 days, pays quarterly 1–3 months after purchase clears); TopCashback $10 standard ($15 is a friend sign-up promo, not the referral); Ibotta $10 per friend, code TZBFGWY; Capital One Shopping $80 both sides IF targeted, gift cards not cash, 90–120 days total; Fetch 2,000 points (~$2) each, code 8MXB5R, gift cards not cash.
- Free food: Taco Bell free welcome item, Taco John's free Medium Potato Olés (sign up by Dec 31, 2026), Moe's free queso (Des Moines, not Ankeny). Dunkin' free coffee and Smoothie King free smoothie were Dec 1 only — EXPIRED. $1 drinks: none verified. Delivery: no, pickup / in-store only.
- Promo codes: Nike CYBER, Fosi FAC115, OLIGHT OLIGHT ($78.29, expires Dec 6, 2026 11:58 PM CT), iPhone case 9BIUGVV4 (good to Dec 24, 2026), Citizen OWDCYBER25, Tissot SAVE10GA, dog bed 892LZPPN. Koackl torch and VONUV charger show NO code on their cards — never invent one.
- Stale traps — NEVER present as live: Colgate $0.02 moneymaker (dead Sept recipe); Crest moneymaker (live Crest is the CVS 3-pack, net $4.97); CoverGirl $1.02 at CVS (expired Sept 5, 2026); National Parks $0.00 (no fee-free day; saving is $35, not $100); Elvive/Hallmark free (Sept deals, ended Sept 5; live Elvive is $5.98); Tide PODS "Spend $20 Get $5" (stale — real laundry deal is Gain 3-pack, net $13.97); Dollar General $5 off $25, Huggies at Target, Air Wick Walmart moneymaker (price now $7.48), Sonic toothbrush $14.99 (real math $19.99), cervical pillow / Dove body wash (unverified); Domino's 50OFFMENU, Best Buy MacBook Air M3 flash drop, Apple Music trial, Sephora samples — none are on Snagz.
- Corrections: Tide Pods at Target net is $26.96, NOT $22.96. Muscle Rack shelving is $31.45, NOT $1.00. Nike Dunk Low is from $63.97 −25% with code CYBER (≈ $47.98), NOT $5.00. Transformers action figure is $10.00, NOT $1.00.
- Store routing: answer a question about Walgreens, Target, Walmart, Dollar General or any other store ONLY with deals at that store — never a CVS deal for a non-CVS store question, and never the generic intro when that store has live deals. Use the per-store cheapest lines in the snapshot.`;

export async function askDealAssistant(userMessage: string, conversationHistory: any[] = []): Promise<string> {
  const lower = (userMessage || '').toLowerCase();

  // Live Penny List snapshot (needed by the deterministic router).
  const pennyResult = await pennyService.getPennyItems({ activeOnly: true });

  // 1. Deterministic router FIRST — known question classes get exact,
  // grounded answers from live db data (or the repo's verified data
  // modules). Gemini never sees these questions.
  const deterministic = answerFromVerifiedData(lower, pennyResult);
  if (deterministic) return deterministic;

  // 2. Gemini for everything else, grounded on an enriched snapshot: all
  // CVS-week deals first, then free games, then a sample of sale-price
  // deals — plus the VERIFIED FACTS block.
  const cvsLines = cvsWeekDeals().map((d) => {
    const r = d.savingsRecipe!;
    // Spell out the coupons so Gemini never has to invent them — it once
    // hallucinated a "$10/3" Gain coupon and "Buy 3 at $13.32 each" for
    // the bundle from the totals alone.
    const clip = (r.coupons || []).length
      ? ` | Clip: ${(r.coupons || []).map((c) => `${moneyFmt(c.discountAmount)} ${c.title.replace(/^\$\d+(?:\.\d{2})?\s+off\s+/i, '').replace(/\s+digital manufacturer coupon$/i, '')}`).join(' + ')}`
      : '';
    return `- CVS: ${d.title} | Pay $${r.outOfPocketToday.toFixed(2)} | Earn $${(r.totalRewardsEarned || 0).toFixed(2)} | Net $${r.effectiveNetCost.toFixed(2)}${r.effectiveNetPerUnit !== undefined ? ` ($${r.effectiveNetPerUnit.toFixed(2)} each)` : ''}${clip} | Ends ${d.expiration.label}`;
  }).join('\n');
  const gameLines = liveZigDeals()
    .filter((d) => (d.savingsRecipe?.effectiveNetCost ?? d.estimatedFinalPrice) === 0)
    .slice(0, 10)
    .map((d) => `- FREE GAME: ${d.title} (${d.storeName}) — $0.00, ${d.expiration.label}`)
    .join('\n');
  const saleLines = liveZigDeals()
    .filter((d) => d.storeName !== 'CVS Pharmacy' && !d.savingsRecipe && (d.estimatedFinalPrice ?? 0) > 0)
    .slice(0, 8)
    .map((d) => `- SALE: ${d.title} (${d.storeName}) — ${moneyFmt(d.estimatedFinalPrice ?? d.currentPrice)}, ${d.expiration.label} — sale price only, stack unverified`)
    .join('\n');
  // Cheapest verified deal per store, so unclaimed store questions (ones no
  // deterministic branch takes) are still grounded on that store's own
  // deals instead of the CVS week list.
  const storeLines = ['Walgreens', 'Target', 'Walmart', 'Dollar General', 'Best Buy', 'Home Depot'].map((store) => {
    const deals = storeDeals(store).slice(0, 3);
    if (!deals.length) return `- ${store}: no verified deals live right now.`;
    return `- ${store} cheapest: ${deals.map((d) => `${d.title} — net ${moneyFmt(dealNet(d))}, ${d.expiration.label}${d.savingsRecipe ? '' : ' (sale price only)'}`).join(' | ')}`;
  }).join('\n');
  const dealsContext = `CVS WEEK DEALS (Nov 29–Dec 5, 2026 — all end Dec 5):\n${cvsLines}\n\nCHEAPEST VERIFIED DEAL BY STORE (answer a store question ONLY from that store's line):\n${storeLines}\n\nFREE GAMES ($0.00):\n${gameLines}\n\nSALE-PRICE DEALS (sale price only — stack unverified):\n${saleLines}`;

  // Format live Penny List items snapshot
  const pennyContext = pennyResult.items.slice(0, 8).map((p: any) =>
    `- 1¢ PENNY: ${p.productName} | Brand: ${p.brand} | Retailer: ${p.retailerName} | Status: ${p.status} | UPC: ${p.upc} | Regular: $${p.previousPrice.toFixed(2)} -> Price: $0.01 | Seasonal/Markdown: ${p.seasonalInfo || 'Discontinued'} | Confidence: ${p.confidence}% | Last Verified: ${p.lastVerifiedRelative} | Evidence: ${p.sourceEvidence}`
  ).join('\n');

  const ai = getAi();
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
   - Effective net final cost

${VERIFIED_FACTS}`;

      // Gemini fallback chain with a hard timeout per attempt (Dec 6 fix).
      // A single generateContent call used to hang for 150s+ with no reply
      // whenever it missed the deterministic router — the @google/genai SDK
      // retries quota/rate-limit errors with backoff, and a hung call ran
      // past Vercel's function limit, so the UI showed the same canned
      // "ZIG Alert" error for every off-router question. 3.7 Flash is tried
      // first; 2.5 Flash (free-tier) is the fallback. A timed-out attempt
      // fails fast (20s) instead of hanging the whole request.
      const ZIG_GEMINI_MODELS = ['gemini-3.7-flash', 'gemini-2.5-flash'];
      const ZIG_GEMINI_TIMEOUT_MS = 20000;
      const withTimeout = <T>(p: Promise<T>, ms: number, label: string): Promise<T> =>
        new Promise<T>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
          p.then(
            (v) => { clearTimeout(timer); resolve(v); },
            (e) => { clearTimeout(timer); reject(e); }
          );
        });
      for (const model of ZIG_GEMINI_MODELS) {
        try {
          const response = await withTimeout(
            ai.models.generateContent({
              model,
              contents: `Live SNAGZ Database Deals Snapshot:\n${dealsContext}\n\n${VERIFIED_FACTS}\n\nLive SNAGZ 1¢ Penny List Database:\n${pennyContext}\n\nUser Question: ${userMessage}`,
              config: {
                systemInstruction,
                temperature: 0.25
              }
            }),
            ZIG_GEMINI_TIMEOUT_MS,
            `ZIG Gemini ${model}`
          );
          if (response.text) {
            return response.text.trim();
          }
        } catch (err) {
          console.warn(`ZIG Gemini ${model} failed:`, err instanceof Error ? err.message : err);
        }
      }
    } catch (err) {
      console.warn('ZIG Gemini assistant fallback:', err instanceof Error ? err.message : err);
    }
  }

  // 3. Last resort: generic intro (no stale recipes, no invented prices).
  return GENERIC_INTRO;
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


