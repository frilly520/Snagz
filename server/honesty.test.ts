import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isDeadDealHonest,
  isDeadPromoCodeHonest,
  sanitizeDeal,
  sanitizePromoCode,
  sanitizeStore,
  dealMoney,
  affiliateNetworkForUrl,
  outboundLinksForDeal,
  promoPortalForDeal,
  ttlMsForDeal,
  titleStatedPrice,
  extractRestrictions,
} from '../src/utils/dealHonesty';
import { parseSlickdealsPrices } from './collectors/slickdealsCollector';
import { calculateDealScore } from './pipeline';

const NOW = Date.parse('2026-12-29T12:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();

function baseDeal(over: any = {}): any {
  return {
    id: 'deal-test',
    title: 'Test deal',
    description: '',
    storeId: 'store-cvs',
    storeName: 'CVS Pharmacy',
    storeDomain: 'cvs.com',
    targetUrl: 'https://www.cvs.com/shop/beauty/skin-care',
    directMerchantUrl: 'https://www.cvs.com/shop/beauty/skin-care',
    isAffiliateLink: false,
    freeClassification: 'NOT_FREE',
    originalPrice: 10,
    currentPrice: 8,
    estimatedFinalPrice: 8,
    dealScore: 99,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: 99,
    scoreFactors: { discountDepth: 90, reliability: 85, priceHistoryAdvantage: 80, stackPotential: 90, communityTrust: 75 },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: iso(NOW - 60 * 60 * 1000),
      lastSuccessful: iso(NOW - 60 * 60 * 1000),
      method: 'community_consensus',
      source: 'Hip2Save RSS',
      confidenceScore: 98,
      userConfirmations: 430,
      userFailureReports: 1,
      lastUserConfirmedAgo: '3 minutes ago',
    },
    expiration: {
      expirationDate: '2027-01-05',
      expirationSource: 'retailer_terms',
      expirationConfidence: 99,
      label: 'Expires in 7 days',
      isExpiringSoon: false,
      isExpired: false,
    },
    priceAnalysis: {
      currentPrice: 8, originalPrice: 10, lowestObserved: 0, highestObserved: 10,
      typicalHistoricalPrice: 9, isRealDiscount: true, historicalSaleFrequency: 'Rare',
      verdict: 'ALL_TIME_LOW', verdictReason: 'fabricated',
      history: [{ date: '2026-08-30', price: 0, retailer: 'CVS Pharmacy' }],
    },
    popularityCount: 880,
    createdAt: iso(NOW - 60 * 60 * 1000),
    tags: [],
    ...over,
  };
}

test('dateless deals expire by source TTL instead of living forever', () => {
  const fresh = baseDeal({ expiration: { label: 'x', isExpired: false, isExpiringSoon: false, expirationSource: 'unknown', expirationConfidence: 90 } });
  assert.equal(isDeadDealHonest(fresh, NOW), false); // observed 1h ago, RSS TTL 72h
  const stale = baseDeal({
    expiration: { label: 'x', isExpired: false, isExpiringSoon: false, expirationSource: 'unknown', expirationConfidence: 90 },
    verification: { ...baseDeal().verification, lastChecked: iso(NOW - 73 * 3600e3), lastSuccessful: iso(NOW - 73 * 3600e3) },
    createdAt: iso(NOW - 73 * 3600e3),
  });
  assert.equal(isDeadDealHonest(stale, NOW), true);
  const noObserved = baseDeal({
    expiration: { label: 'x', isExpired: false, isExpiringSoon: false, expirationSource: 'unknown', expirationConfidence: 90 },
    verification: { status: 'ACTIVE', lastChecked: '', lastSuccessful: '', method: 'community_consensus', source: 'Hip2Save RSS', confidenceScore: 90, userConfirmations: 0, userFailureReports: 0 },
    createdAt: '',
  });
  assert.equal(isDeadDealHonest(noObserved, NOW), true);
});

test('seed dateless deals are never live; dated deals die at expiry (date-only = end of day)', () => {
  const seed = baseDeal({ id: 'kcl-thing', expiration: { label: 'x', isExpired: false, isExpiringSoon: false, expirationSource: 'unknown', expirationConfidence: 90 } });
  assert.equal(ttlMsForDeal(seed), 0);
  assert.equal(isDeadDealHonest(seed, NOW), true);
  const endsToday = baseDeal({ expiration: { expirationDate: '2026-12-29', label: 'x', isExpired: false, isExpiringSoon: false, expirationSource: 'retailer_terms', expirationConfidence: 90 } });
  assert.equal(isDeadDealHonest(endsToday, NOW), false);
  const endedYesterday = baseDeal({ expiration: { expirationDate: '2026-12-28', label: 'x', isExpired: false, isExpiringSoon: false, expirationSource: 'retailer_terms', expirationConfidence: 90 } });
  assert.equal(isDeadDealHonest(endedYesterday, NOW), true);
});

test('sanitize kills default trust/history scores with zero evidence', () => {
  const d = sanitizeDeal(baseDeal(), NOW);
  assert.equal(d.scoreFactors.reliability, null);
  assert.equal(d.scoreFactors.priceHistoryAdvantage, null);
  assert.equal(d.scoreFactors.communityTrust, null);
  assert.equal(d.dataConfidence, null);
  assert.equal(d.verification.confidenceScore, null);
  assert.equal(d.verification.userConfirmations, 0);
  assert.equal(d.priceAnalysis, undefined);
  assert.equal(d.popularityCount, 0);
  assert.equal(d.scoreEvidence.state, 'INSUFFICIENT_DATA');
  // Discount depth is computed from real prices only: (10-8)/10 = 20.
  assert.equal(d.dealScore, 20);
  assert.equal(d.verification.lastUserConfirmedAgo, undefined);
  assert.match(d.expiration.label, /Ends Jan 5, 2027/);
});

test('pipeline calculateDealScore has no reliability/history/trust defaults', () => {
  const s = calculateDealScore({ originalPrice: 10, currentPrice: 5, estimatedSavingsPercent: 50 } as any);
  assert.equal(s.factors!.reliability, null);
  assert.equal(s.factors!.priceHistoryAdvantage, null);
  assert.equal(s.factors!.communityTrust, null);
  assert.equal(s.score, 50);
});

test('FREE only when checkout today is $0; net-zero is pay/earn/net', () => {
  const netZero = baseDeal({
    freeClassification: '$0_FREE',
    discountDisplay: '100% $0 FREE',
    savingsRecipe: {
      whatToBuy: '2x thing', quantityRequired: 2, regularUnitPrice: 5, regularTotalPrice: 10,
      saleTotalPrice: 8, coupons: [], totalCouponsDiscount: 4, outOfPocketToday: 4,
      rewardsEarned: [], totalRewardsEarned: 4, cashbackRebates: [], totalCashbackRebates: 0,
      effectiveNetCost: 0, effectiveNetPerUnit: 0, isMoneyMaker: false,
    },
  });
  const d = sanitizeDeal(netZero, NOW);
  assert.equal(d.freeClassification, 'NOT_FREE');
  assert.equal(d.priceLabel, 'Pay $4.00, earn $4.00 back (net $0.00)');
  assert.equal(d.discountDisplay, 'Pay $4.00, earn $4.00 back (net $0.00)');
  assert.match(d.freeRequirementNote, /not free at checkout/);
  const trulyFree = sanitizeDeal(baseDeal({ freeClassification: '$0_FREE', currentPrice: 0, estimatedFinalPrice: 0 }), NOW);
  assert.equal(trulyFree.freeClassification, '$0_FREE');
  assert.equal(dealMoney(trulyFree).isTrulyFree, true);
});

test('affiliate detection preserves tags and orders monetized links first', () => {
  assert.equal(affiliateNetworkForUrl('https://www.amazon.com/dp/B123?tag=snagz-20&subid=abc'), 'Amazon Associates');
  assert.equal(affiliateNetworkForUrl('https://www.cvs.com/shop'), null);
  const d = sanitizeDeal(baseDeal({
    storeName: 'Amazon', storeDomain: 'amazon.com',
    targetUrl: 'https://www.amazon.com/dp/B123',
    affiliateUrl: 'https://www.amazon.com/dp/B123?tag=snagz-20&ascsubtag=deal-test',
  }), NOW);
  assert.equal(d.isAffiliateLink, true);
  assert.equal(d.affiliateNetwork, 'Amazon Associates');
  assert.match(d.targetUrl, /tag=snagz-20/);
  assert.match(d.targetUrl, /ascsubtag=deal-test/);
  assert.equal(d.outboundLinks[0].isAffiliateLink, true);
  assert.match(d.affiliateDisclosureText, /may earn a commission/);
  const plain = sanitizeDeal(baseDeal(), NOW);
  assert.equal(plain.isAffiliateLink, false);
  assert.match(plain.affiliateDisclosureText, /Sovrn\/VigLink/);
});

test('CVS clip link names the coupon and points at the coupon center, not a category page', () => {
  const d = sanitizeDeal(baseDeal({
    savingsRecipe: {
      whatToBuy: '2x Colgate', quantityRequired: 2, regularUnitPrice: 4.99, regularTotalPrice: 9.98,
      saleTotalPrice: 8, coupons: [{ title: '$2.00/2 Colgate digital', type: 'MANUFACTURER', discountAmount: 2, clipRequired: true, source: 'CVS App' }],
      totalCouponsDiscount: 2, outOfPocketToday: 6, rewardsEarned: [], totalRewardsEarned: 5,
      cashbackRebates: [], totalCashbackRebates: 0, effectiveNetCost: 1, effectiveNetPerUnit: 0.5, isMoneyMaker: false,
    },
  }), NOW);
  assert.equal(d.clipLink.url, 'https://www.cvs.com/extracare/coupons');
  assert.match(d.clipLink.label, /\$2\.00\/2 Colgate/);
  const links = outboundLinksForDeal(d);
  assert.ok(links.some((l) => l.kind === 'clip'));
});

test('promo code + portal layer surfaces code-voids-cashback warning, no invented rate', () => {
  const withPortal = baseDeal({
    code: 'SAVE20',
    savingsRecipe: {
      whatToBuy: 'x', quantityRequired: 1, regularUnitPrice: 10, regularTotalPrice: 10, saleTotalPrice: 10,
      coupons: [], totalCouponsDiscount: 2, outOfPocketToday: 8, rewardsEarned: [], totalRewardsEarned: 0,
      cashbackRebates: [{ provider: 'Rakuten', amount: 0.4, type: 'CASHBACK', submissionRequirement: 'portal', verificationStatus: 'ACTIVE' }],
      totalCashbackRebates: 0.4, effectiveNetCost: 7.6, effectiveNetPerUnit: 7.6, isMoneyMaker: false,
    },
  });
  const info = promoPortalForDeal(withPortal);
  assert.equal(info.codeVoidsCashbackRisk, true);
  assert.match(info.warnings[0], /may void Rakuten/);
  const d = sanitizeDeal(withPortal, NOW);
  assert.equal(d.promoPortal.codeVoidsCashbackRisk, true);
  assert.ok(d.stackWarnings.some((w: string) => /void/.test(w)));
  const codeOnly = promoPortalForDeal(baseDeal({ code: 'SAVE20' }));
  assert.equal(codeOnly.portalCashback, null); // never invented
  assert.match(codeOnly.warnings[0], /no portal rate is included/);
});

test('promo codes: dateless expire, VERIFIED requires checkout test', () => {
  const stale = { code: 'X', verificationStatus: 'UNVERIFIED', lastVerifiedTimestamp: NOW - 73 * 3600e3 };
  assert.equal(isDeadPromoCodeHonest(stale, NOW), true);
  const unknown = { code: 'X', verificationStatus: 'VERIFIED', lastVerifiedTimestamp: 0, expirationDate: '2027-01-01' };
  assert.equal(isDeadPromoCodeHonest(unknown, NOW), false); // dated, not yet expired
  const s: any = sanitizePromoCode({ ...unknown, lastVerified: '1 hour ago' }, NOW);
  assert.equal(s.verificationStatus, 'UNVERIFIED');
  assert.match(s.lastVerified, /Not verified/);
  assert.match(s.portalWarning, /void cashback-portal/);
});

test('store sanitizer: real counts, null verified score, no invented cashback rate', () => {
  const s = sanitizeStore({ id: 'store-cvs', dealCount: 140, couponCount: 65, verifiedScore: 98, cashbackRate: 3 }, 0, 2);
  assert.equal(s.dealCount, 0);
  assert.equal(s.couponCount, 2);
  assert.equal(s.verifiedScore, null);
  assert.equal(s.cashbackRate, undefined);
});

import { buildDealFromRaw, buildCouponFromRaw, feedManager } from './collectors/feedManager';
import { observedAtFromRssItem } from './collectors/xmlParser';

test('RSS observed time is pubDate, never fetch time', () => {
  assert.equal(
    observedAtFromRssItem({ title: 'x', link: 'https://x', description: '', pubDate: 'Mon, 01 Dec 2026 12:00:00 GMT' }),
    '2026-12-01T12:00:00.000Z',
  );
  assert.equal(observedAtFromRssItem({ title: 'x', link: 'https://x', description: '' }), '');
});

test('collector builder: no fabricated scores/confirmations/popularity, affiliate from URL', () => {
  const d: any = buildDealFromRaw({
    title: 'Widget', description: '', storeName: 'Amazon', currentPrice: 10, originalPrice: 20,
    targetUrl: 'https://www.amazon.com/dp/B0123?tag=snagz-20', source: 'Slickdeals Public RSS Feed',
    sourceUrl: 'https://slickdeals.net/x', dateCollected: '2026-12-29T00:00:00.000Z',
    observedAt: '2026-12-29T00:00:00.000Z', expirationDate: null, verificationStatus: 'COMMUNITY_REPORTED',
  } as any, 't1');
  assert.equal(d.dealScore, null);
  assert.equal(d.dataConfidence, null);
  assert.equal(d.verification.confidenceScore, null);
  assert.equal(d.verification.userConfirmations, 0);
  assert.equal(d.popularityCount, 0);
  assert.equal(d.isAffiliateLink, true);
  assert.match(d.targetUrl, /tag=snagz-20/);
});

test('feedManager rejects dateless past-TTL raw deal and coupon', () => {
  const old = new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString();
  assert.equal(feedManager.processDeal({
    title: 'Old RSS deal unique-xyz', description: '', storeName: 'CVS', storeId: 'store-cvs',
    currentPrice: 5, targetUrl: 'https://example.com/old-xyz', source: 'Hip2Save RSS',
    sourceUrl: 'https://hip2save.com/x', dateCollected: old, observedAt: old,
    expirationDate: null, verificationStatus: 'COMMUNITY_REPORTED',
  } as any), 'skipped');
  assert.equal(feedManager.processCoupon({
    storeName: 'CVS', storeSlug: 'cvs', code: 'OLDXYZ', discount: '10% OFF',
    discountType: 'PERCENT_OFF', description: '', source: 'Slickdeals Public RSS Feed',
    sourceUrl: 'https://slickdeals.net/x', dateCollected: old, observedAt: old,
    expirationDate: null, verificationStatus: 'UNVERIFIED',
  } as any), 'skipped');
  const c: any = buildCouponFromRaw({
    storeName: 'CVS', storeSlug: 'cvs', code: 'NEWXYZ', discount: '10% OFF',
    discountType: 'PERCENT_OFF', description: '', source: 'x', sourceUrl: 'https://x',
    dateCollected: '', observedAt: '', expirationDate: null, verificationStatus: 'UNVERIFIED',
  } as any, 'p1');
  assert.equal(c.lastVerifiedTimestamp, 0);
  assert.match(c.lastVerified, /no observation date/);
});

test('unknown price ($0 + NOT_FREE) is not FREE', () => {
  const m = dealMoney({ currentPrice: 0, estimatedFinalPrice: 0, freeClassification: 'NOT_FREE' });
  assert.equal(m.isTrulyFree, false);
  assert.equal(m.checkoutToday, null);
  assert.equal(dealMoney({ currentPrice: 0, freeClassification: '$0_FREE' }).isTrulyFree, true);
});

import { askDealAssistant, localFallbackAnswer, liveFacts } from './ai';

test('ZIG offline fallback is specific local data, never generic intro', async () => {
  const noMatch = localFallbackAnswer('zxqvbnm unobtainium widget');
  assert.match(noMatch, /No live match|Closest live matches/);
  assert.match(noMatch, /AI is offline/);
  assert.doesNotMatch(noMatch, /Hey, I’m ZIG/);
  const answer = await askDealAssistant('what promo codes are there');
  assert.doesNotMatch(answer, /CYBER|9BIUGVV4|FAC115/); // expired Dec codes pulled
  const nike = await askDealAssistant('nike promo code');
  assert.match(nike, /ended|No live|not live/i);
  assert.doesNotMatch(nike, /Code: CYBER/);
  const free = await askDealAssistant('find me something free');
  assert.doesNotMatch(free, /net-zero.*FREE(?!.*not)/i);
  assert.match(liveFacts(), /FREE means checkout today is \$0/);
  assert.match(liveFacts(), /Live deals: \d+ total, CVS: \d+/);
});

import { mapAiDeal } from './liveCouponService';
import { sanitizePennyItem } from './pennyService';
import { sanitizePriceFinderProduct } from './priceComparison';
import { getFallbackDeals, getFallbackStores } from '../src/services/fallbackDeals';
import { db, dealDedupeKey } from './db';
import { getEligibleDeals } from './seo';

test('AI-suggested deal: unverified, pay/earn/net, null scores', () => {
  const d: any = mapAiDeal({
    productName: 'Widget 2-pack', storeName: 'CVS Pharmacy', regularPrice: 10, salePrice: 8,
    couponAmount: 2, couponDescription: '$2 digital', outOfPocketToday: 6,
    rewardsEarnedAmount: 6, rewardsEarnedName: 'ExtraBucks', url: 'https://www.cvs.com/x',
  }, 0);
  assert.equal(d.verification.status, 'UNVERIFIED');
  assert.equal(d.dealScore, null);
  assert.equal(d.dataConfidence, null);
  assert.equal(d.verification.userConfirmations, 0);
  assert.match(d.discountDisplay, /Pay \$6\.00, earn \$6\.00 back \(net \$0\.00\)/);
});

test('penny stale seed pulled, confidence null, absolute date', () => {
  const item: any = sanitizePennyItem({
    id: 'p1', status: 'CONFIRMED_PENNY', confidence: 98,
    lastVerifiedTimestamp: '2026-09-06T10:15:00Z', lastVerifiedRelative: 'Moments ago',
    verificationHistory: [{ id: 'v', timestamp: '2026-09-06T10:15:00Z', confidenceScore: 98 }],
  } as any, Date.parse('2026-12-29T00:00:00Z'));
  assert.equal(item.status, 'NO_LONGER_ACTIVE');
  assert.equal(item.confidence, null);
  assert.match(item.lastVerifiedRelative, /2026-09-06/);
});

test('price-finder sanitizer: insufficient history, no portal rate/freshness', () => {
  const p: any = sanitizePriceFinderProduct({
    id: 'x', title: 'Widget', retailersCheckedCount: 18,
    priceHistory: { currentPrice: 10, thirtyDayLow: 8, thirtyDayAverage: 12, ninetyDayLow: 7, allTimeLow: 7 },
    dealScore: { rating: 'AMAZING_DEAL', label: 'Amazing', explanation: '', historyConfidence: 'SUFFICIENT' },
    listings: [{ id: 'l', retailerName: 'Amazon', itemPrice: 10, shippingPrice: 0, estimatedTotal: 10, cashbackPercentage: 5, lastChecked: '4 mins ago', lastCheckedTimestamp: 0 }],
    similarProducts: [],
  } as any);
  assert.equal(p.dealScore.historyConfidence, 'INSUFFICIENT');
  assert.equal(p.priceHistory.thirtyDayAverage, 0);
  assert.equal(p.listings[0].cashbackPercentage, 0);
  assert.equal(p.listings[0].lastChecked, 'No observation date on file');
  assert.equal(p.retailersCheckedCount, 1);
});

test('canonical counts agree: API db, stores, SEO, fallback live-only', () => {
  const counts = db.getLiveCounts();
  const cvsStore = db.getLiveStores().find((s) => s.id === 'store-cvs');
  const seoCvs = getEligibleDeals().filter((d) => d.storeId === 'store-cvs').length;
  assert.equal(cvsStore?.dealCount, counts.cvs);
  assert.equal(seoCvs, counts.cvs);
  assert.equal(getEligibleDeals().length, counts.total);
  for (const d of getFallbackDeals()) {
    assert.equal((d as any).scoreEvidence?.reliability, 'INSUFFICIENT_DATA');
  }
  for (const s of getFallbackStores()) assert.equal(s.verifiedScore, null);
});


// --- Production pricing fixes (Dec 30): exact live-bug cases ---

test('title price parsing: last stated title price, never body mining', () => {
  assert.equal(titleStatedPrice('$1000 Marriott Bonvoy eGift Card (Email Delivery) $900'), 900);
  assert.equal(titleStatedPrice('24-Count Glad Heavy Duty Plastic Spoons (Clear) $1.51 w/ S&S'), 1.51);
  assert.equal(titleStatedPrice('330-Lb Costway Capacity Folding Platform Cart Dolly $39.28 + Free Shipping'), 39.28);
  assert.equal(titleStatedPrice("Nike Men's Calm Mules (Grey/Grey) $30.73 + Free Shipping"), 30.73);
  assert.equal(titleStatedPrice('Widget $20 (reg $35)'), 20);
  assert.equal(titleStatedPrice('Save $5 on Widget'), null);
  assert.equal(titleStatedPrice('Widget $5 off'), null);
});

test('slickdeals prices: exact production cases, original only explicit', () => {
  assert.deepEqual(
    parseSlickdealsPrices('$1000 Marriott Bonvoy eGift Card (Email Delivery) $900', 'Get $1 in rewards'),
    { currentPrice: 900, originalPrice: undefined });
  assert.equal(parseSlickdealsPrices('Glad Spoons $1.51 w/ S&S', 'only $0.08 each, was $35').currentPrice, 1.51);
  assert.equal(parseSlickdealsPrices('Costway Dolly $39.28 + Free Shipping', '$1 handling').currentPrice, 39.28);
  assert.equal(parseSlickdealsPrices("Nike Mules $30.73 + Free Shipping", '10% back = $3.07').currentPrice, 30.73);
  assert.deepEqual(
    parseSlickdealsPrices('Widget $20', 'Reg. $35 at retail'),
    { currentPrice: 20, originalPrice: 35 });
  assert.equal(parseSlickdealsPrices('No price in title', 'body says $4.99').currentPrice, 0);
});

test('sanitize guardrail: checkout contradicting title price is corrected', () => {
  const cases: [string, number, number][] = [
    ['$1000 Marriott Bonvoy eGift Card (Email Delivery) $900', 1, 900],
    ['24-Count Glad Heavy Duty Plastic Spoons (Clear) $1.51 w/ S&S', 0.08, 1.51],
    ['330-Lb Costway Dolly $39.28 + Free Shipping', 1, 39.28],
    ["Nike Men's Calm Mules $30.73 + Free Shipping", 3.07, 30.73],
  ];
  for (const [title, bad, good] of cases) {
    const d: any = sanitizeDeal(baseDeal({ title, currentPrice: bad, estimatedFinalPrice: bad, originalPrice: good * 2 }), NOW);
    assert.equal(d.currentPrice, good, title);
    assert.equal(d.checkoutToday, good, title);
    assert.ok(d.dealScore === null || d.dealScore <= 50, `${title} score ${d.dealScore}`);
    assert.doesNotMatch(d.priceLabel, /Pay \$1\.00|Pay \$0\.08|Pay \$3\.07/);
  }
  // A recipe stack may legitimately price below half the title price.
  const stacked: any = sanitizeDeal(baseDeal({
    title: 'Shampoo $12.99 at CVS', currentPrice: 12.99, estimatedFinalPrice: 2,
    savingsRecipe: { outOfPocketToday: 2, delayedValue: 0, effectiveNetCost: 2, coupons: [] },
  }), NOW);
  assert.equal(stacked.checkoutToday, 2);
});

test('restrictions extracted from deal text into payload', () => {
  const d: any = sanitizeDeal(baseDeal({
    title: 'Pringles $4.49 (excludes Mingles)',
    description: 'Limit 4 per household. Digital coupon required. In-store only.',
  }), NOW);
  const joined = (d.restrictions || []).join(' | ').toLowerCase();
  assert.match(joined, /excludes mingles/);
  assert.match(joined, /limit 4/);
  assert.match(joined, /in-store only/);
  assert.deepEqual(extractRestrictions({ title: 'Plain deal $5', description: 'Nice product.' }), []);
});


test('dedupe key: near-duplicate variants collapse, sizes stay distinct', () => {
  const a: any = { storeId: 'store-cvs', storeName: 'CVS Pharmacy', currentPrice: 2.99,
    title: 'Well Market popcorn 5 oz. — CVS Pharmacy Weekly Ad' };
  const b: any = { storeId: 'store-cvs', storeName: 'CVS Pharmacy', currentPrice: 2.99,
    title: 'Well Market Popcorn 5 oz (Weekly Ad) - CVS' };
  assert.equal(dealDedupeKey(a), dealDedupeKey(b));
  const big: any = { ...a, title: 'Well Market popcorn 10 oz. — CVS Pharmacy Weekly Ad' };
  assert.notEqual(dealDedupeKey(a), dealDedupeKey(big));
  const priced: any = { ...a, currentPrice: 3.49 };
  assert.notEqual(dealDedupeKey(a), dealDedupeKey(priced));
  const otherStore: any = { ...a, storeId: 'store-walgreens', storeName: 'Walgreens' };
  assert.notEqual(dealDedupeKey(a), dealDedupeKey(otherStore));
});

test('round2 title pricing: exact live mismatches both directions', () => {
  assert.equal(titleStatedPrice('CVS Shopping Haul: Pay Only $5.62 for $52.92 Worth of Essentials'), 5.62);
  assert.equal(titleStatedPrice('Junior Bacon Cheeseburger 1¢ with Purchase at Wendy’s'), 0.01);
  assert.equal(titleStatedPrice('OLLY Body Scrub $2 Shipped at Amazon'), 2);
  assert.equal(titleStatedPrice('Kraft Deluxe Mac & Cheese 3-Pack Only $4.70 Shipped on Amazon (Just $1.56 Per Box!)'), 4.7);
  assert.equal(titleStatedPrice('Dollar General | $6 Off (2) Select Gift Cards In-Store'), null);
  const cases: [string, number, number][] = [
    ['CVS Shopping Haul: Pay Only $5.62 for $52.92 Worth of Essentials', 52.92, 5.62],
    ['Junior Bacon Cheeseburger 1¢ with Purchase at Wendy’s', 1, 0.01],
    ['OLLY Body Scrub $2 Shipped at Amazon', 4.34, 2],
    ['Kraft Deluxe Mac & Cheese 3-Pack Only $4.70 Shipped on Amazon (Just $1.56 Per Box!)', 6.72, 4.7],
  ];
  for (const [title, bad, good] of cases) {
    const d: any = sanitizeDeal(baseDeal({ title, currentPrice: bad, estimatedFinalPrice: bad, outOfPocketPrice: bad }), NOW);
    assert.equal(d.checkoutToday, good, title);
    assert.equal(d.priceCorrectedFromTitle, true, title);
  }
  // Discount mined as price / FREE title charged: unverified, never silent.
  const dg: any = sanitizeDeal(baseDeal({ title: 'Dollar General | $6 Off (2) Select Gift Cards In-Store', currentPrice: 6, estimatedFinalPrice: 6 }), NOW);
  assert.equal(dg.checkoutToday, null);
  assert.match(dg.priceLabel, /\$6\.00 OFF — shelf price not in data/);
  const tide: any = sanitizeDeal(baseDeal({ title: 'FREE Tide Jumbo To Go Stain Pen at Walmart', currentPrice: 5.97, estimatedFinalPrice: 5.97, outOfPocketPrice: 5.97 }), NOW);
  assert.equal(tide.checkoutToday, null);
  assert.match(tide.priceLabel, /FREE per title — checkout price not verified/);
  assert.notEqual(tide.freeClassification, '$0_FREE');
  // BOGO / $-off with no price: honest discount label, no invented price.
  const bogo: any = sanitizeDeal(baseDeal({ title: 'BOGO 50% Mix & Match Vitamins', currentPrice: undefined, estimatedFinalPrice: undefined, originalPrice: undefined }), NOW);
  assert.equal(bogo.checkoutToday, null);
  assert.match(bogo.priceLabel, /BOGO 50% OFF — shelf price not in data/);
  const save5: any = sanitizeDeal(baseDeal({ title: 'Save $5.00 off (2) Laundry', currentPrice: undefined, estimatedFinalPrice: undefined, originalPrice: undefined }), NOW);
  assert.match(save5.priceLabel, /\$5\.00 OFF — shelf price not in data/);
  // Earn-back renders when a recipe actually carries delayed value.
  const earn: any = sanitizeDeal(baseDeal({ title: 'Shampoo at CVS', savingsRecipe: { outOfPocketToday: 6.98, delayedValue: 8, effectiveNetCost: -1.02, coupons: [] } }), NOW);
  assert.equal(earn.earnBack, 8);
  assert.match(earn.priceLabel, /Pay \$6\.98, earn \$8\.00 back/);
});

test('round2 dedupe: repeated size tokens, ANY filler, subset listings', () => {
  const pop1: any = { storeId: 'store-cvs', storeName: 'CVS Pharmacy', currentPrice: 2.99, title: 'Well Market popcorn 5 oz. 5 oz. — CVS Pharmacy Weekly Ad' };
  const pop2: any = { storeId: 'store-cvs', storeName: 'CVS Pharmacy', currentPrice: 2.99, title: 'Well Market popcorn 5 oz. — CVS Pharmacy Weekly Ad' };
  assert.equal(dealDedupeKey(pop1), dealDedupeKey(pop2));
  const g1: any = { storeId: 'store-cvs', storeName: 'CVS Pharmacy', currentPrice: 4.49, title: 'ANY Garnier Fructis shampoo/conditioner 11.3-13 oz. — CVS Pharmacy Weekly Ad' };
  const g2: any = { storeId: 'store-cvs', storeName: 'CVS Pharmacy', currentPrice: 4.49, title: 'Garnier Fructis shampoo/conditioner 11.3-13 oz. — CVS Pharmacy Weekly Ad' };
  assert.equal(dealDedupeKey(g1), dealDedupeKey(g2));
  const big: any = { ...pop2, title: 'Well Market popcorn 10 oz. — CVS Pharmacy Weekly Ad' };
  assert.notEqual(dealDedupeKey(pop2), dealDedupeKey(big));
});

// --- Dec 31, 2026 freebies/all-sources round ---
import { classifyFreeOffer, extractEarnBack, resolveProductUrl, isSourceSiteUrl } from './collectors/matchupParser';
import { isSourceSiteLink } from '../src/utils/dealHonesty';

test('FREE headline with no price classifies $0_FREE', () => {
  const v = classifyFreeOffer('Starbucks FREE Protein Cold Foam January 1st–4th', 'Redeem in the app');
  assert.equal(v?.classification, '$0_FREE');
  assert.equal(v?.checkoutToday, 0);
});

test('free after ExtraBucks is FREE_AFTER_REWARDS with pay/earn/net, never FREE', () => {
  const v = classifyFreeOffer(
    'Colgate Toothpaste $3.99 at CVS',
    'Pay $3.99, get $4 ExtraBucks. Free after ExtraBucks, final cost FREE.'
  );
  assert.equal(v?.classification, 'FREE_AFTER_REWARDS');
  assert.equal(v?.earnBack, 4);
  assert.ok((v?.netCost ?? 99) <= 0.25);
});

test('cents price is NEARLY_FREE', () => {
  const v = classifyFreeOffer('Candy Bar 89¢ at Dollar General', '');
  assert.equal(v?.classification, 'NEARLY_FREE');
  assert.equal(v?.checkoutToday, 0.89);
});

test('sample kit and trial classify honestly', () => {
  assert.equal(classifyFreeOffer('Score a FREE Wellness Sample Kit at Target', '')?.classification, 'FREE_SAMPLE');
  assert.equal(classifyFreeOffer('Get 3 FREE Audiobooks with Audiobooks.com Trial!', '')?.classification, 'FREE_TRIAL');
});

test('earn-back extraction: register rewards / ibotta', () => {
  assert.equal(extractEarnBack('Get $5 Register Rewards when you buy 2')?.amount, 5);
  assert.equal(extractEarnBack('$1.50 Ibotta cash back offer')?.amount, 1.5);
});

test('link rule: destination is product/store, never source site', () => {
  const url = resolveProductUrl({
    articleHtml: '<a href="https://hip2save.com/other-post">more</a> <a href="https://www.target.com/p/wellness-kit/-/A-123">Shop now</a>',
    storeDomain: 'target.com', storeName: 'Target', title: 'FREE Wellness Sample Kit at Target',
  });
  assert.ok(url.includes('target.com/p/'));
  assert.equal(isSourceSiteUrl('https://hip2save.com/x'), true);
  assert.equal(isSourceSiteLink('https://www.southernsavers.com/cvs-deal'), true);
  const fallback = resolveProductUrl({ storeDomain: 'cvs.com', storeName: 'CVS Pharmacy', title: 'Colgate Toothpaste $3.99 at CVS' });
  assert.ok(fallback.startsWith('https://www.cvs.com/search'));
});

test('sanitize replaces source-site targetUrl with retailer search', () => {
  const d = sanitizeDeal(baseDeal({
    title: 'Colgate Toothpaste at CVS', storeName: 'CVS Pharmacy', storeDomain: 'cvs.com',
    targetUrl: 'https://hip2save.com/colgate-deal', directMerchantUrl: 'https://hip2save.com/colgate-deal',
    currentPrice: 3.99, estimatedFinalPrice: 3.99,
  }), NOW);
  assert.ok(!isSourceSiteLink(d.targetUrl));
  assert.ok(String(d.targetUrl).includes('cvs.com/search'));
});

test('dealMoney explicit pay/earn/net split', () => {
  const m = dealMoney({ checkoutToday: 3.99, earnBack: 4, netCost: -0.01, currentPrice: 3.99, estimatedFinalPrice: -0.01, freeClassification: 'FREE_AFTER_REWARDS' });
  assert.equal(m.checkoutToday, 3.99);
  assert.equal(m.earnBack, 4);
  assert.equal(m.isTrulyFree, false);
  assert.match(m.label, /Pay \$3\.99, earn \$4\.00 back/);
});
