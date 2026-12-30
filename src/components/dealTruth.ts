/**
 * Client-side honesty layer for deal features (scan verdict, trip plan,
 * basket optimizer, ZIG offline answers, truth score).
 *
 * Rules enforced here, mirroring server/stackMath.ts (Stage 2 core):
 * - FREE only when checkout-today is truly $0 on a live, dated offer.
 *   Otherwise: "Pay $X, earn $Y back (net $Z)" — delayed rewards/rebates
 *   never lower what you pay at the register today.
 * - No invented prices/rates/history/trust. Missing data produces an
 *   explicit insufficient-data state, never a fabricated number.
 * - Expired deals are dead: verdict "skip", excluded from trip/basket.
 * - A promo code in the stack can void cashback-portal earnings, so
 *   portal value is excluded from the net (with a warning) when both
 *   are present. Portal fields may be absent from the API — handled.
 * - Truth score is evidence-only. Zero evidence = "Unverified" with no
 *   numeric score; dealScore/dataConfidence/confidenceScore claims in
 *   the payload are NOT evidence and are ignored.
 */
import type { Deal, Store } from '../types';
import { hasLiveExpiry, isDealExpiredNow, getDisplayTitle, isVerifiedFree } from '../utils/seo';
import { extractRestrictions } from '../utils/dealHonesty';
import { rankByTrueNet, validateAndPriceStack } from '../../server/stackMath';

export { rankByTrueNet };

const round2 = (n: number) => Number(n.toFixed(2));
const isNum = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

export const money = (v: number) =>
  `${v < 0 ? '−' : ''}$${Math.abs(v).toFixed(2)}`;

// ---------------------------------------------------------------------------
// Pricing: checkout today vs delayed earn-back vs true net
// ---------------------------------------------------------------------------

export interface DealPricing {
  /** What you pay at the register today. Undefined = not in the data. */
  checkoutToday?: number;
  /** Delayed value (store rewards + receipt rebates + portal). Null = unknown. */
  delayedValue: number | null;
  /** checkoutToday - delayedValue. Undefined when either side is unknown. */
  trueNet?: number;
  /** Portal cashback excluded because a promo code may void it. */
  excludedPortalCashback: number;
  portalWarning?: string;
  warnings: string[];
  restrictions: string[];
  expired: boolean;
  liveDated: boolean;
  /** True only when checkout today is $0 on a live dated offer. */
  isFreeCheckout: boolean;
  source: 'recipe' | 'fields' | 'insufficient';
}

const PORTAL_PATTERN =
  /rakuten|topcashback|capital one shopping|befrugal|swagbucks|mr\.?\s*rebates|activejunky|cashback portal|portal cashback/i;

function portalAmountFromDeal(deal: Deal): { amount: number; name?: string } {
  const anyDeal = deal as any;
  // Explicit API fields (may not exist yet — absence is fine).
  for (const field of ['portalCashback', 'cashbackPortal', 'portalCashbackAmount']) {
    const v = anyDeal[field];
    if (isNum(v) && v > 0) return { amount: v, name: anyDeal.portalName || 'cashback portal' };
    if (v && typeof v === 'object' && isNum(v.amount) && v.amount > 0) {
      return { amount: v.amount, name: v.provider || v.name || 'cashback portal' };
    }
  }
  // Recipe rebates paid through a portal (vs receipt apps like Ibotta/Fetch).
  let amount = 0;
  let name: string | undefined;
  for (const rebate of deal.savingsRecipe?.cashbackRebates || []) {
    if (rebate.verificationStatus === 'PENDING') continue;
    if (PORTAL_PATTERN.test(rebate.provider || '')) {
      amount = round2(amount + Math.max(0, rebate.amount || 0));
      name = rebate.provider;
    }
  }
  if (amount > 0) return { amount, name };
  // Stacking components labelled as portal cashback.
  for (const c of deal.stacking?.components || []) {
    if (c.type === 'cashback' && PORTAL_PATTERN.test(`${c.title} ${c.description || ''}`)) {
      amount = round2(amount + Math.max(0, c.discountAmount || 0));
      name = c.title;
    }
  }
  return { amount, name };
}

export function dealRestrictions(deal: Deal): string[] {
  const out: string[] = [];
  const push = (s?: string | null) => {
    const t = (s || '').trim();
    if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
  };
  push(deal.freeRequirementNote);
  push(deal.loyaltyActionText);
  if (deal.loyaltyRequired && !deal.loyaltyActionText) {
    push(`Requires ${deal.loyaltyProgramName || 'store loyalty account'}`);
  }
  const recipe = deal.savingsRecipe;
  if (recipe) {
    if ((recipe.quantityRequired || 1) > 1) push(`Buy ${recipe.quantityRequired} required`);
    const scenario = recipe.transactionScenario;
    if (scenario) {
      push(
        scenario.thresholdType === 'SPEND'
          ? `Spend ${money(scenario.thresholdAmount)} to earn the reward`
          : `Buy ${scenario.thresholdAmount} to earn the reward`
      );
    }
    for (const coupon of recipe.coupons || []) push(coupon.restrictions);
  }
  for (const req of deal.whyNotFree?.requirements || []) push(req);
  if (deal.channel === 'IN_STORE' || deal.channel === 'IN_STORE_ONLY') push('In-store only');
  if (deal.channel === 'ONLINE' || deal.channel === 'ONLINE_ONLY') push('Online only');
  if (deal.isLocalOnly) push(deal.geoAvailabilityText || 'Local stores only');
  push(deal.termsAndConditions);
  // Restrictions stated in the deal's own title/description (limit,
  // excludes, membership, S&S, clip, ...) — surfaced, not buried.
  for (const r of extractRestrictions(deal)) push(r);
  return out.slice(0, 6);
}

export function priceDeal(deal: Deal): DealPricing {
  const expired = isDealExpiredNow(deal);
  const liveDated = hasLiveExpiry(deal);
  const warnings: string[] = [...(deal.savingsRecipe?.stackWarnings || [])];
  const restrictions = dealRestrictions(deal);
  const hasPromoCode = Boolean(
    deal.code || (deal.savingsRecipe?.coupons || []).some((c) => c.code)
  );
  const portal = portalAmountFromDeal(deal);
  const portalWarning =
    hasPromoCode && portal.amount > 0
      ? `Promo code + ${portal.name || 'cashback portal'}: using a promo code can void portal cashback, so ${money(portal.amount)} portal value is excluded from the net below.`
      : undefined;
  if (portalWarning) warnings.push(portalWarning);

  const recipe = deal.savingsRecipe;
  if (recipe) {
    // Cross-check the recipe through the Stage 2 math core when we have
    // the components; the recipe's own split wins when present (server
    // already priced it), but a mismatch is surfaced, never hidden.
    const checkout = isNum(recipe.checkoutToday)
      ? recipe.checkoutToday
      : isNum(recipe.outOfPocketToday)
        ? recipe.outOfPocketToday
        : undefined;
    let delayed: number | null = null;
    if (isNum(recipe.delayedValue)) {
      delayed = recipe.delayedValue;
    } else if (
      isNum(recipe.totalRewardsEarned) ||
      isNum(recipe.totalCashbackRebates)
    ) {
      const pending = (recipe.cashbackRebates || [])
        .filter((r) => r.verificationStatus === 'PENDING')
        .reduce((s, r) => s + Math.max(0, r.amount || 0), 0);
      delayed = round2(
        (recipe.totalRewardsEarned || 0) +
          Math.max(0, (recipe.totalCashbackRebates || 0) - pending)
      );
      if (pending > 0) {
        warnings.push(`${money(pending)} in PENDING rebates excluded until confirmed.`);
      }
    }
    if (checkout !== undefined && delayed !== null && portalWarning) {
      delayed = round2(Math.max(0, delayed - portal.amount));
    }
    const claimedNet = isNum(recipe.trueNetCost)
      ? recipe.trueNetCost
      : isNum(recipe.effectiveNetCost)
        ? recipe.effectiveNetCost
        : undefined;
    let trueNet: number | undefined;
    if (checkout !== undefined && delayed !== null) {
      trueNet = round2(checkout - delayed);
      if (claimedNet !== undefined && !portalWarning && Math.abs(trueNet - claimedNet) > 0.02) {
        warnings.push(
          `Math check: pay ${money(checkout)} − earn back ${money(delayed)} = ${money(trueNet)}, but the listing claims net ${money(claimedNet)}.`
        );
      }
    } else {
      trueNet = claimedNet;
    }
    for (const rejected of recipe.rejectedComponents || []) {
      warnings.push(`${rejected.title}: ${rejected.reason}`);
    }
    return {
      checkoutToday: checkout,
      delayedValue: delayed,
      trueNet,
      excludedPortalCashback: portalWarning ? portal.amount : 0,
      portalWarning,
      warnings,
      restrictions,
      expired,
      liveDated,
      isFreeCheckout: checkout === 0 && liveDated && !expired,
      source: checkout === undefined && trueNet === undefined ? 'insufficient' : 'recipe',
    };
  }

  // No recipe: estimatedFinalPrice is checkout-today per the Stage 2 CVS
  // rule; without components we cannot split earn-back, so delayed is
  // unknown unless the payload states it explicitly.
  const anyDeal = deal as any;
  const checkout = isNum(anyDeal.checkoutToday)
    ? anyDeal.checkoutToday
    : isNum(deal.outOfPocketPrice)
    ? deal.outOfPocketPrice
    : isNum(deal.estimatedFinalPrice)
      ? deal.estimatedFinalPrice
      : isNum(deal.currentPrice)
        ? deal.currentPrice
        : undefined;
  let delayed: number | null = isNum(anyDeal.delayedValue)
    ? anyDeal.delayedValue
    : isNum(anyDeal.earnBack)
      ? anyDeal.earnBack
      : isNum(anyDeal.earnBackAmount)
        ? anyDeal.earnBackAmount
        : null;
  if (delayed !== null && portalWarning) {
    delayed = round2(Math.max(0, delayed - portal.amount));
  }
  if (checkout === undefined) {
    return {
      checkoutToday: undefined,
      delayedValue: delayed,
      trueNet: undefined,
      excludedPortalCashback: portalWarning ? portal.amount : 0,
      portalWarning,
      warnings,
      restrictions,
      expired,
      liveDated,
      isFreeCheckout: false,
      source: 'insufficient',
    };
  }
  // A $0/negative checkout with no dated offer behind it is not a price.
  if (checkout <= 0 && !liveDated) {
    warnings.push('Listed at $0 or less with no expiry date on file — not verified.');
    return {
      checkoutToday: undefined,
      delayedValue: delayed,
      trueNet: undefined,
      excludedPortalCashback: portalWarning ? portal.amount : 0,
      portalWarning,
      warnings,
      restrictions,
      expired,
      liveDated,
      isFreeCheckout: false,
      source: 'insufficient',
    };
  }
  return {
    checkoutToday: Math.max(0, checkout),
    delayedValue: delayed,
    trueNet: delayed !== null ? round2(Math.max(0, checkout) - delayed) : Math.max(0, checkout),
    excludedPortalCashback: portalWarning ? portal.amount : 0,
    portalWarning,
    warnings,
    restrictions,
    expired,
    liveDated,
    isFreeCheckout: checkout === 0 && liveDated && !expired,
    source: 'fields',
  };
}

/**
 * THE shared $0-free predicate — homepage Freebies count/list and the
 * Freebies hub both use this exact function, so their numbers can never
 * disagree. True $0 checkout on a live dated offer, verified as free.
 * A recipe moneymaker classified NOT_FREE with $0 checkout counts on
 * BOTH surfaces or neither — never one.
 */
export function isVerifiedFreeCheckout(deal: Deal): boolean {
  return priceDeal(deal).isFreeCheckout && isVerifiedFree(deal);
}

/** "FREE" only for true $0 checkout; else the pay/earn/net split. */
export function formatPayEarn(pricing: DealPricing): string {
  if (pricing.expired) return 'Expired — not a live price';
  if (pricing.checkoutToday === undefined) return 'Price not in the data — insufficient data';
  if (pricing.isFreeCheckout) return 'FREE — $0.00 at checkout today';
  if (pricing.checkoutToday === 0) {
    return 'Listed $0 at checkout, but no live expiry date — unverified';
  }
  if (pricing.delayedValue !== null && pricing.delayedValue > 0 && pricing.trueNet !== undefined) {
    return `Pay ${money(pricing.checkoutToday)} today, earn ${money(pricing.delayedValue)} back (net ${money(pricing.trueNet)})`;
  }
  return `Pay ${money(pricing.checkoutToday)} today`;
}

// Re-exported so feature code prices ad-hoc stacks through the same core.
export { validateAndPriceStack };

// ---------------------------------------------------------------------------
// Truth score: evidence only, zero evidence = unverified (no number)
// ---------------------------------------------------------------------------

export interface TruthEvidence {
  label: string;
  present: boolean;
  points: number;
}

export interface TruthScore {
  /** Null when there is zero evidence — never a default high score. */
  score: number | null;
  label: 'Strong evidence' | 'Some evidence' | 'Weak evidence' | 'Unverified' | 'Expired';
  evidence: TruthEvidence[];
}

export function truthScore(deal: Deal): TruthScore {
  const pricing = priceDeal(deal);
  const evidence: TruthEvidence[] = [];

  const expiryDate = deal.expiration?.expirationDate;
  const hasFutureDate =
    !!expiryDate && Number.isFinite(Date.parse(expiryDate)) && Date.parse(expiryDate) >= Date.now() && !pricing.expired;
  evidence.push({
    label: hasFutureDate
      ? `Live expiry date on file (${deal.expiration?.expirationDate || 'dated offer'})`
      : pricing.expired
        ? 'Expiry date has passed'
        : 'No live expiry date on file',
    present: hasFutureDate,
    points: 25,
  });

  const status = deal.verification?.status;
  const lastChecked = deal.verification?.lastChecked
    ? Date.parse(deal.verification.lastChecked)
    : NaN;
  const verified =
    (status === 'VERIFIED_ACTIVE' || status === 'ACTIVE') &&
    Number.isFinite(lastChecked) &&
    lastChecked <= Date.now() + 60_000;
  evidence.push({
    label: verified
      ? `Verification status ${status}, last checked ${deal.verification.lastChecked}`
      : 'No dated verification record',
    present: verified,
    points: 15,
  });

  const hasSourceUrl = Boolean(deal.sourceUrl || (deal.sourcesList || []).some((s) => s.sourceUrl));
  const hasSourceName = Boolean(deal.sourceName || (deal.sourcesList || []).length > 0);
  evidence.push({
    label: hasSourceUrl
      ? `Source link on file (${deal.sourceName || 'listed source'})`
      : hasSourceName
        ? `Source named (${deal.sourceName || 'listed source'}), no link`
        : 'No source named',
    present: hasSourceUrl || hasSourceName,
    points: hasSourceUrl ? 20 : hasSourceName ? 10 : 0,
  });

  // Math check: recipe split must reconcile, or plain prices must be
  // monotonic (regular >= sale >= checkout). A mismatch earns nothing.
  let mathOk = false;
  let mathLabel = 'No prices to check the math against';
  const recipe = deal.savingsRecipe;
  if (recipe && pricing.checkoutToday !== undefined && pricing.delayedValue !== null) {
    const claimed = isNum(recipe.trueNetCost) ? recipe.trueNetCost : recipe.effectiveNetCost;
    if (isNum(claimed)) {
      mathOk =
        Math.abs(pricing.checkoutToday - pricing.delayedValue - claimed) <= 0.02 ||
        pricing.excludedPortalCashback > 0;
      mathLabel = mathOk
        ? 'Stack math reconciles (pay − earn back = net)'
        : 'Stack math does not reconcile with the claimed net';
    }
  } else if (
    isNum(deal.originalPrice) &&
    pricing.checkoutToday !== undefined &&
    deal.originalPrice >= pricing.checkoutToday
  ) {
    mathOk = true;
    mathLabel = 'Prices are consistent (regular ≥ checkout)';
  } else if (pricing.checkoutToday !== undefined) {
    mathLabel = 'Checkout price present, no regular price to check against';
  }
  evidence.push({ label: mathLabel, present: mathOk, points: mathOk ? (recipe ? 20 : 10) : 0 });

  // Channel alone ("In-store only") is not evidence; substantive terms are.
  const hasRestrictions = pricing.restrictions.some(
    (r) => !/^(In-store only|Online only)$/.test(r)
  );
  evidence.push({
    label: hasRestrictions
      ? `Restrictions/terms stated (${pricing.restrictions.length})`
      : 'No restrictions or terms stated',
    present: hasRestrictions,
    points: 10,
  });

  const confirmations = deal.verification?.userConfirmations ?? 0;
  const failures = deal.verification?.userFailureReports ?? 0;
  const communityOk = confirmations > 0 && confirmations > failures;
  evidence.push({
    label:
      confirmations + failures > 0
        ? `Community reports: ${confirmations} worked / ${failures} failed`
        : 'No community confirmations',
    present: communityOk,
    points: 10,
  });

  const score = evidence.reduce((s, e) => s + (e.present ? e.points : 0), 0);
  if (pricing.expired) return { score: score || null, label: 'Expired', evidence };
  if (score === 0) return { score: null, label: 'Unverified', evidence };
  return {
    score,
    label: score >= 75 ? 'Strong evidence' : score >= 45 ? 'Some evidence' : 'Weak evidence',
    evidence,
  };
}

// ---------------------------------------------------------------------------
// Scan-and-verdict
// ---------------------------------------------------------------------------

export type Verdict = 'GOOD_DEAL' | 'FAIR' | 'SKIP' | 'INSUFFICIENT_DATA';

export interface DealVerdict {
  verdict: Verdict;
  headline: string;
  reason: string;
  pricing: DealPricing;
  truth: TruthScore;
}

export function verdictForDeal(
  deal: Deal,
  matchKind: 'barcode' | 'name' | 'manual' = 'barcode'
): DealVerdict {
  const pricing = priceDeal(deal);
  const truth = truthScore(deal);
  const caveat =
    matchKind === 'name'
      ? ' Name match only — confirm the size/variant matches before you buy.'
      : '';

  if (pricing.expired) {
    return {
      verdict: 'SKIP',
      headline: 'Skip — expired',
      reason: `This offer's expiry has passed, so it is not a live price.${caveat}`,
      pricing,
      truth,
    };
  }
  if (pricing.checkoutToday === undefined || pricing.trueNet === undefined) {
    return {
      verdict: 'INSUFFICIENT_DATA',
      headline: 'Insufficient data',
      reason:
        `Snagz has no verified checkout price for this item in the live data, ` +
        `so no verdict is possible — we won't invent one.${caveat}`,
      pricing,
      truth,
    };
  }
  const failures = deal.verification?.userFailureReports ?? 0;
  const confirmations = deal.verification?.userConfirmations ?? 0;
  if (failures >= 3 && failures > confirmations * 2) {
    return {
      verdict: 'SKIP',
      headline: 'Skip — reported not working',
      reason: `${failures} shoppers reported this failing vs ${confirmations} confirmations.${caveat}`,
      pricing,
      truth,
    };
  }
  if (pricing.isFreeCheckout) {
    return {
      verdict: 'GOOD_DEAL',
      headline: 'Good deal — free at checkout',
      reason: `${formatPayEarn(pricing)}.${caveat}`,
      pricing,
      truth,
    };
  }
  if (pricing.trueNet <= 0 && pricing.liveDated) {
    return {
      verdict: 'GOOD_DEAL',
      headline: 'Good deal — moneymaker after earn-back',
      reason: `${formatPayEarn(pricing)}. The earn-back is delayed, not register money.${caveat}`,
      pricing,
      truth,
    };
  }
  const regular = isNum(deal.originalPrice) && deal.originalPrice > 0 ? deal.originalPrice : undefined;
  if (regular === undefined) {
    return {
      verdict: 'INSUFFICIENT_DATA',
      headline: 'Insufficient data to judge value',
      reason:
        `${formatPayEarn(pricing)}, but there is no regular-price baseline ` +
        `in the data to judge it against.${caveat}`,
      pricing,
      truth,
    };
  }
  const ratio = pricing.trueNet / regular;
  if (ratio >= 0.98) {
    return {
      verdict: 'SKIP',
      headline: 'Skip — no real saving',
      reason: `${formatPayEarn(pricing)} vs regular ${money(regular)}.${caveat}`,
      pricing,
      truth,
    };
  }
  if (ratio <= 0.6 && (truth.score ?? 0) >= 45) {
    return {
      verdict: 'GOOD_DEAL',
      headline: 'Good deal',
      reason: `${formatPayEarn(pricing)} vs regular ${money(regular)} (${Math.round((1 - ratio) * 100)}% under regular, evidence: ${truth.label.toLowerCase()}).${caveat}`,
      pricing,
      truth,
    };
  }
  return {
    verdict: 'FAIR',
    headline: 'Fair price',
    reason:
      `${formatPayEarn(pricing)} vs regular ${money(regular)}` +
      ((truth.score ?? 0) < 45
        ? ` — discount looks ${ratio <= 0.6 ? 'deep' : 'modest'} but evidence is ${truth.label.toLowerCase()}, so verify at the shelf.`
        : '.') +
      caveat,
    pricing,
    truth,
  };
}

// ---------------------------------------------------------------------------
// One-trip plan from saved deals
// ---------------------------------------------------------------------------

export interface TripStoreGroup {
  storeName: string;
  deals: Deal[];
  checkoutToday: number;
  delayedValue: number;
  trueNet: number;
  unknownPriceCount: number;
  earliestExpiry?: string;
}

export interface TripPlan {
  stores: TripStoreGroup[];
  checkoutToday: number;
  delayedValue: number;
  trueNet: number;
  unknownPriceCount: number;
  /** Expired saved deals, excluded from the trip and its totals. */
  expiredExcluded: Deal[];
}

export function buildTripPlan(savedDeals: Deal[]): TripPlan {
  const live = savedDeals.filter((d) => !isDealExpiredNow(d));
  const expiredExcluded = savedDeals.filter((d) => isDealExpiredNow(d));
  const byStore = new Map<string, Deal[]>();
  for (const deal of live) {
    const key = deal.storeName || 'Unknown store';
    byStore.set(key, [...(byStore.get(key) || []), deal]);
  }
  const stores: TripStoreGroup[] = [...byStore.entries()].map(([storeName, deals]) => {
    const sorted = [...deals].sort((a, b) => {
      const ea = a.expiration?.expirationDate || '9999';
      const eb = b.expiration?.expirationDate || '9999';
      return ea.localeCompare(eb) || (priceDeal(a).trueNet ?? Infinity) - (priceDeal(b).trueNet ?? Infinity);
    });
    let checkoutToday = 0;
    let delayedValue = 0;
    let unknownPriceCount = 0;
    for (const deal of sorted) {
      const p = priceDeal(deal);
      if (p.checkoutToday === undefined) unknownPriceCount += 1;
      else checkoutToday = round2(checkoutToday + p.checkoutToday);
      if (p.delayedValue) delayedValue = round2(delayedValue + p.delayedValue);
    }
    return {
      storeName,
      deals: sorted,
      checkoutToday,
      delayedValue,
      trueNet: round2(checkoutToday - delayedValue),
      unknownPriceCount,
      earliestExpiry: sorted
        .map((d) => d.expiration?.expirationDate)
        .filter(Boolean)
        .sort()[0],
    };
  });
  // Trip order: soonest-expiring store first, then biggest checkout.
  stores.sort(
    (a, b) =>
      (a.earliestExpiry || '9999').localeCompare(b.earliestExpiry || '9999') ||
      b.checkoutToday - a.checkoutToday
  );
  const checkoutToday = round2(stores.reduce((s, g) => s + g.checkoutToday, 0));
  const delayedValue = round2(stores.reduce((s, g) => s + g.delayedValue, 0));
  return {
    stores,
    checkoutToday,
    delayedValue,
    trueNet: round2(checkoutToday - delayedValue),
    unknownPriceCount: stores.reduce((s, g) => s + g.unknownPriceCount, 0),
    expiredExcluded,
  };
}

// ---------------------------------------------------------------------------
// Basket optimizer: best store/stack combo from existing deals only
// ---------------------------------------------------------------------------

export interface BasketPick {
  item: string;
  deal: Deal;
  pricing: DealPricing;
}

export interface BasketResult {
  picks: BasketPick[];
  /** Items with no live priced deal — price unknown, never invented. */
  unmatched: string[];
  checkoutToday: number;
  delayedValue: number;
  trueNet: number;
  /** Best single store covering the most items, when one exists. */
  singleStore: {
    storeName: string;
    picks: BasketPick[];
    missing: string[];
    checkoutToday: number;
    delayedValue: number;
    trueNet: number;
  } | null;
}

const STOP = new Set(['the', 'and', 'with', 'for', 'pack', 'count', 'oz', 'ct']);
export function itemTokens(item: string): string[] {
  return item
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

export function dealsForItem(item: string, deals: Deal[]): Deal[] {
  const tokens = itemTokens(item);
  if (tokens.length === 0) return [];
  return deals.filter((deal) => {
    if (isDealExpiredNow(deal)) return false;
    const hay = `${deal.title} ${deal.productName || ''} ${deal.brand || ''} ${deal.category || ''}`.toLowerCase();
    // Brand/first token must hit, plus at least half the tokens — same
    // strictness as the barcode name match, so "air" never matches shoes.
    if (!hay.includes(tokens[0])) return false;
    const matched = tokens.filter((t) => hay.includes(t)).length;
    return matched >= Math.ceil(tokens.length / 2);
  });
}

export function optimizeBasket(items: string[], deals: Deal[]): BasketResult {
  const picks: BasketPick[] = [];
  const unmatched: string[] = [];
  const candidatesByItem = new Map<string, BasketPick[]>();

  for (const item of items) {
    const candidates = dealsForItem(item, deals)
      .map((deal) => ({ item, deal, pricing: priceDeal(deal) }))
      .filter(
        (c): c is BasketPick =>
          c.pricing.checkoutToday !== undefined && c.pricing.trueNet !== undefined
      );
    const ranked = rankByTrueNet(candidates, (c) => ({
      trueNetCost: c.pricing.trueNet as number,
      checkoutToday: c.pricing.checkoutToday as number,
    }));
    candidatesByItem.set(item, ranked);
    if (ranked.length > 0) picks.push(ranked[0]);
    else unmatched.push(item);
  }

  const totals = (list: BasketPick[]) => {
    const checkoutToday = round2(list.reduce((s, p) => s + (p.pricing.checkoutToday || 0), 0));
    const delayedValue = round2(list.reduce((s, p) => s + (p.pricing.delayedValue || 0), 0));
    return { checkoutToday, delayedValue, trueNet: round2(checkoutToday - delayedValue) };
  };

  // Best single-store combo: most items covered, then lowest true net.
  const storeNames = new Set<string>();
  for (const ranked of candidatesByItem.values()) {
    for (const c of ranked) storeNames.add(c.deal.storeName);
  }
  let singleStore: BasketResult['singleStore'] = null;
  for (const storeName of storeNames) {
    const storePicks: BasketPick[] = [];
    const missing: string[] = [];
    for (const item of items) {
      const atStore = (candidatesByItem.get(item) || []).filter(
        (c) => c.deal.storeName === storeName
      );
      if (atStore.length > 0) storePicks.push(atStore[0]);
      else missing.push(item);
    }
    if (storePicks.length === 0) continue;
    const candidate = { storeName, picks: storePicks, missing, ...totals(storePicks) };
    if (
      !singleStore ||
      candidate.picks.length > singleStore.picks.length ||
      (candidate.picks.length === singleStore.picks.length &&
        candidate.trueNet < singleStore.trueNet)
    ) {
      singleStore = candidate;
    }
  }

  return { picks, unmatched, ...totals(picks), singleStore };
}

// ---------------------------------------------------------------------------
// Store counts: ONE predicate everywhere (homepage, directory, store page)
// ---------------------------------------------------------------------------

export function dealBelongsToStore(deal: Deal, store: Pick<Store, 'id' | 'domain'>): boolean {
  return deal.storeId === store.id || (Boolean(store.domain) && deal.storeDomain === store.domain);
}

export function countDealsForStore(deals: Deal[], store: Pick<Store, 'id' | 'domain'>): number {
  return deals.filter((d) => dealBelongsToStore(d, store)).length;
}

// ---------------------------------------------------------------------------
// ZIG offline/local answer: real deals only, honest when there are none
// ---------------------------------------------------------------------------

export function localZigAnswer(query: string, deals: Deal[]): string {
  const q = query.toLowerCase();
  const live = deals.filter((d) => !isDealExpiredNow(d));
  if (live.length === 0) {
    return (
      "ZIG (offline/local data): I don't have any live deals loaded right now, " +
      "so I can't name a price or a code without inventing one. Reconnect and ask again."
    );
  }

  let pool = live;
  const notes: string[] = [];

  const budgetMatch = q.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  const wantsFree = /\bfree\b/.test(q);
  const wantsMoneyMaker = /money ?maker|profit|earn/.test(q);
  const wantsExpiring = /expir|today|ending/.test(q);

  // Store named in the query (from the data itself, not a hard-coded list).
  const storeNames = [...new Set(live.map((d) => d.storeName).filter(Boolean))];
  const namedStore = storeNames.find((name) => {
    const first = name.toLowerCase().split(/\s+/)[0];
    return first.length >= 3 && q.includes(first);
  });
  if (namedStore) {
    pool = pool.filter((d) => d.storeName === namedStore);
    notes.push(`at ${namedStore}`);
  }
  if (wantsFree) {
    pool = pool.filter((d) => priceDeal(d).isFreeCheckout);
    notes.push('that are truly $0.00 at checkout today');
  }
  if (wantsMoneyMaker) {
    pool = pool.filter((d) => {
      const p = priceDeal(d);
      return p.liveDated && p.trueNet !== undefined && p.trueNet < 0;
    });
    notes.push('that net negative after delayed earn-back');
  }
  if (wantsExpiring) {
    const soon = Date.now() + 3 * 24 * 60 * 60 * 1000;
    pool = pool.filter((d) => {
      const exp = d.expiration?.expirationDate
        ? Date.parse(d.expiration.expirationDate)
        : NaN;
      return Number.isFinite(exp) && exp >= Date.now() - 86_400_000 && exp <= soon;
    });
    notes.push('expiring within 3 days');
  }
  if (budgetMatch) {
    const budget = Number(budgetMatch[1]);
    pool = pool.filter((d) => {
      const p = priceDeal(d);
      return p.checkoutToday !== undefined && p.checkoutToday <= budget;
    });
    notes.push(`with checkout today ≤ ${money(budget)}`);
  }

  // Keyword narrowing when no structured filter matched anything specific.
  if (!namedStore && !wantsFree && !wantsMoneyMaker && !wantsExpiring && !budgetMatch) {
    const tokens = itemTokens(query).filter(
      (t) => !['best', 'deal', 'deals', 'find', 'what', 'show', 'give', 'build', 'transaction', 'shoes'].includes(t) || t === 'shoes'
    );
    if (tokens.length > 0) {
      const narrowed = pool.filter((d) => {
        const hay = `${d.title} ${d.productName || ''} ${d.brand || ''} ${d.category || ''} ${d.storeName}`.toLowerCase();
        return tokens.some((t) => hay.includes(t));
      });
      if (narrowed.length > 0) pool = narrowed;
      else {
        return (
          `ZIG (offline/local data): no live deal in the loaded data matches "${query.trim()}". ` +
          `I won't invent one — try a store or product name from the deals feed.`
        );
      }
    }
  }

  const priced = pool
    .map((deal) => ({ deal, pricing: priceDeal(deal) }))
    .filter((x) => x.pricing.checkoutToday !== undefined && x.pricing.trueNet !== undefined);
  const ranked = rankByTrueNet(priced, (x) => ({
    trueNetCost: x.pricing.trueNet as number,
    checkoutToday: x.pricing.checkoutToday as number,
  })).slice(0, 5);

  if (ranked.length === 0) {
    return (
      `ZIG (offline/local data): no live priced deals ${notes.join(' ') || 'match that'} ` +
      `in the data I have. That's an insufficient-data answer, not a guess — ` +
      `check the deals feed or ask again when the live feed is back.`
    );
  }

  const lines = ranked.map(({ deal, pricing }, i) => {
    const truth = truthScore(deal);
    const expiry = deal.expiration?.expirationDate
      ? ` Ends ${deal.expiration.expirationDate}.`
      : ' No expiry date on file.';
    const code = deal.code ? ` Code: ${deal.code}.` : '';
    const restrict = pricing.restrictions[0] ? ` Restriction: ${pricing.restrictions[0]}.` : '';
    return `${i + 1}. ${getDisplayTitle(deal)} (${deal.storeName}) — ${formatPayEarn(pricing)}.${code}${expiry} Evidence: ${truth.label.toLowerCase()}${truth.score !== null ? ` (${truth.score}/100)` : ''}.${restrict}`;
  });
  return (
    `ZIG (offline/local data — the live AI endpoint didn't answer, so this is ranked ` +
    `from the ${live.length} live deals already loaded, cheapest true net first):\n` +
    lines.join('\n')
  );
}

/**
 * Store deal-type tab predicate — shared by tab counts and the filtered
 * grid so they can never disagree. Live weekly-ad payloads carry
 * category "Weekly Ad" with dealType "sale" and no isWeeklyAdDeal flag,
 * so category/title evidence counts, not flags alone (CVS tabs read 0
 * while 67 weekly-ad cards showed).
 */
export function matchesStoreDealType(deal: Deal, type: string): boolean {
  if (type === 'ALL') return true;
  const d: any = deal;
  const cat = String(d.category || '').toLowerCase();
  const text = `${d.title || ''} ${d.description || ''}`.toLowerCase();
  if (type === 'WEEKLY_AD')
    return Boolean(d.isWeeklyAdDeal || d.weeklyAdInfo || d.dealType === 'WEEKLY_AD_ITEM'
      || cat.includes('weekly ad') || /weekly ad|circular/.test(text));
  if (type === 'DIGITAL_COUPON')
    return d.dealType === 'DIGITAL_COUPON' || Boolean(d.code)
      || cat.includes('coupon') || /digital coupon|clip (the |this )?(coupon|offer)/.test(text);
  if (type === 'REWARDS')
    return d.dealType === 'STORE_REWARDS' || Boolean(d.loyaltyRequired)
      || /extrabucks|store rewards|loyalty|rewards back/.test(text);
  if (type === 'CLEARANCE')
    return d.dealType === 'CLEARANCE' || cat.includes('clearance') || /clearance/.test(text);
  return true;
}
