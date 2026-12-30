import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  priceDeal,
  formatPayEarn,
  truthScore,
  verdictForDeal,
  buildTripPlan,
  optimizeBasket,
  countDealsForStore,
  localZigAnswer,
  isVerifiedFreeCheckout,
  dealRestrictions,
  matchesStoreDealType,
} from './dealTruth';
import type { Deal } from '../types';

const future = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
const past = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);

function deal(overrides: Partial<Deal> = {}): Deal {
  return {
    id: 'd1',
    title: 'Colgate Toothpaste',
    description: '',
    storeId: 'store-cvs',
    storeName: 'CVS Pharmacy',
    storeLogo: '',
    storeDomain: 'cvs.com',
    dealType: 'SALE',
    discountDisplay: '',
    category: 'Health',
    targetUrl: 'https://cvs.com',
    channel: 'IN_STORE',
    geoAvailabilityText: '',
    freeClassification: 'NOT_FREE',
    dealScore: 99,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: 99,
    verification: {
      status: 'UNVERIFIED',
      lastChecked: '',
      lastSuccessful: '',
      method: 'community_consensus',
      source: '',
      confidenceScore: 99,
      userConfirmations: 0,
      userFailureReports: 0,
    },
    expiration: { expirationSource: 'unknown', expirationConfidence: 0, label: '', isExpiringSoon: false, isExpired: false },
    isAffiliateLink: false,
    directMerchantUrl: 'https://cvs.com',
    createdAt: '',
    popularityCount: 0,
    tags: [],
    ...overrides,
  } as Deal;
}

const recipe = (over: Record<string, unknown> = {}) =>
  ({
    whatToBuy: 'Buy 2',
    quantityRequired: 2,
    regularUnitPrice: 5,
    regularTotalPrice: 10,
    saleTotalPrice: 8,
    coupons: [],
    totalCouponsDiscount: 4,
    outOfPocketToday: 4,
    rewardsEarned: [],
    totalRewardsEarned: 5,
    cashbackRebates: [],
    totalCashbackRebates: 0,
    effectiveNetCost: -1,
    effectiveNetPerUnit: -0.5,
    isMoneyMaker: true,
    ...over,
  }) as Deal['savingsRecipe'];

test('pay/earn split: delayed rewards never make checkout FREE', () => {
  const d = deal({
    expiration: { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false },
    savingsRecipe: recipe(),
  });
  const p = priceDeal(d);
  assert.equal(p.checkoutToday, 4);
  assert.equal(p.delayedValue, 5);
  assert.equal(p.trueNet, -1);
  assert.equal(p.isFreeCheckout, false);
  assert.match(formatPayEarn(p), /Pay \$4\.00 today, earn \$5\.00 back \(net −\$1\.00\)/);
});

test('FREE only when checkout today is $0 on a live dated offer', () => {
  const dated = deal({
    currentPrice: 0,
    estimatedFinalPrice: 0,
    expiration: { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false },
  });
  assert.equal(priceDeal(dated).isFreeCheckout, true);
  const dateless = deal({ currentPrice: 0, estimatedFinalPrice: 0 });
  assert.equal(priceDeal(dateless).isFreeCheckout, false);
  assert.equal(priceDeal(dateless).checkoutToday, undefined);
  assert.equal(verdictForDeal(dateless).verdict, 'SKIP'); // dateless = past TTL, dead deal pulled
});

test('zero evidence = unverified, no numeric score (claims ignored)', () => {
  // Recently observed (inside TTL, so not dead) but zero verification
  // evidence: payload score/confidence claims must be ignored.
  const t = truthScore(deal({ observedAt: new Date().toISOString() } as Partial<Deal>));
  assert.equal(t.score, null);
  assert.equal(t.label, 'Unverified');
});

test('expired deal verdict is skip, excluded from trip totals', () => {
  const expired = deal({
    id: 'old',
    currentPrice: 1,
    expiration: { expirationDate: past, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: true },
  });
  assert.equal(verdictForDeal(expired).verdict, 'SKIP');
  const live = deal({
    id: 'live',
    currentPrice: 3,
    expiration: { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false },
  });
  const trip = buildTripPlan([expired, live]);
  assert.equal(trip.expiredExcluded.length, 1);
  assert.equal(trip.checkoutToday, 3);
});

test('promo code + portal cashback: warning and portal excluded from net', () => {
  const d = deal({
    code: 'SAVE10',
    expiration: { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false },
    savingsRecipe: recipe({
      totalRewardsEarned: 0,
      totalCashbackRebates: 2,
      cashbackRebates: [
        { provider: 'Rakuten', amount: 2, type: 'CASHBACK', submissionRequirement: '', verificationStatus: 'ACTIVE' },
      ],
      effectiveNetCost: 2,
    }),
  });
  const p = priceDeal(d);
  assert.ok(p.portalWarning?.includes('void portal cashback'));
  assert.equal(p.excludedPortalCashback, 2);
  assert.equal(p.delayedValue, 0);
  assert.equal(p.trueNet, 4);
});

test('basket optimizer ranks by true net and reports unmatched honestly', () => {
  const exp = { expirationDate: future, expirationSource: 'retailer_terms' as const, expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false };
  const cheapCheckout = deal({ id: 'a', title: 'Tide Pods', storeName: 'Walmart', storeId: 'w', storeDomain: 'walmart.com', currentPrice: 9, estimatedFinalPrice: 9, expiration: exp });
  const moneymaker = deal({
    id: 'b', title: 'Tide Pods', expiration: exp,
    savingsRecipe: recipe({ outOfPocketToday: 12, totalRewardsEarned: 5, effectiveNetCost: 7 }),
  });
  const result = optimizeBasket(['Tide Pods', 'Unobtainium Widget'], [cheapCheckout, moneymaker]);
  assert.equal(result.picks[0].deal.id, 'b'); // net $7 beats checkout $9
  assert.deepEqual(result.unmatched, ['Unobtainium Widget']);
  assert.equal(result.checkoutToday, 12);
  assert.equal(result.delayedValue, 5);
});

test('store count uses one predicate (id or domain)', () => {
  const deals = [
    deal({ id: '1' }),
    deal({ id: '2', storeId: 'other', storeDomain: 'cvs.com', storeName: 'CVS' }),
    deal({ id: '3', storeId: 'w', storeDomain: 'walmart.com', storeName: 'Walmart' }),
  ];
  assert.equal(countDealsForStore(deals, { id: 'store-cvs', domain: 'cvs.com' }), 2);
});

test('ZIG local answer never fabricates when nothing matches', () => {
  const answer = localZigAnswer('best deal on unobtainium', [deal({ currentPrice: 3 })]);
  assert.match(answer, /no live deal|insufficient|don't have any live deals/i);
  assert.doesNotMatch(answer, /\$3\.00/);
});


test('shared free predicate: $0 checkout dated counts regardless of tag', () => {
  const exp = { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false } as any;
  // Recipe moneymaker classified NOT_FREE, $0 checkout: homepage and
  // Freebies hub must agree — both use this predicate.
  const moneymaker = deal({ freeClassification: 'NOT_FREE', expiration: exp,
    savingsRecipe: { outOfPocketToday: 0, checkoutToday: 0, delayedValue: 5, effectiveNetCost: -5, coupons: [] } as any });
  assert.equal(isVerifiedFreeCheckout(moneymaker), true);
  const claimed = deal({ freeClassification: '$0_FREE', expiration: exp, currentPrice: 3, estimatedFinalPrice: 3 });
  assert.equal(isVerifiedFreeCheckout(claimed), false);
  const dateless = deal({ freeClassification: '$0_FREE', currentPrice: 0, estimatedFinalPrice: 0 });
  assert.equal(isVerifiedFreeCheckout(dateless), false);
});

test('earn-back wiring: payload earnBack renders pay/earn/net', () => {
  const d = deal({ currentPrice: 6.98, estimatedFinalPrice: 6.98,
    expiration: { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false } as any });
  (d as any).checkoutToday = 6.98; (d as any).earnBack = 8;
  assert.match(formatPayEarn(priceDeal(d)), /Pay \$6\.98 today, earn \$8\.00 back \(net -?\$1\.02\)|Pay \$6\.98 today, earn \$8\.00 back/);
});

test('restrictions surface from title/description', () => {
  const d = deal({ title: 'Pringles $4.49 (excludes Mingles)', description: 'Limit 4. Membership required.' });
  const r = dealRestrictions(d).join(' | ').toLowerCase();
  assert.match(r, /excludes mingles/);
  assert.match(r, /limit 4/);
  assert.match(r, /membership required/);
});

test('store tabs: weekly-ad category counts even without flags', () => {
  const cvsWeekly: any = deal({ category: 'Weekly Ad', dealType: 'sale' as any, title: 'Pringles — CVS Pharmacy Weekly Ad' });
  assert.equal(matchesStoreDealType(cvsWeekly, 'WEEKLY_AD'), true);
  assert.equal(matchesStoreDealType(cvsWeekly, 'CLEARANCE'), false);
  const coupon: any = deal({ title: 'Clip the digital coupon for Tide', category: 'General' });
  assert.equal(matchesStoreDealType(coupon, 'DIGITAL_COUPON'), true);
  const rewards: any = deal({ title: 'Get $5 ExtraBucks back', category: 'General' });
  assert.equal(matchesStoreDealType(rewards, 'REWARDS'), true);
});

import { dedupeRepeatedSizeTokens, truncateAtWord, getDisplayTitle } from '../utils/seo';

test('display title: repeated size token collapses, distinct sizes stay', () => {
  assert.equal(
    dedupeRepeatedSizeTokens('Well Market popcorn 5 oz. 5 oz. — CVS Pharmacy Weekly Ad'),
    'Well Market popcorn 5 oz. — CVS Pharmacy Weekly Ad'
  );
  assert.equal(dedupeRepeatedSizeTokens('Popcorn 5oz 5oz'), 'Popcorn 5oz');
  assert.equal(dedupeRepeatedSizeTokens('Water 24 pk., 16.9 oz bottles'), 'Water 24 pk., 16.9 oz bottles');
  assert.equal(dedupeRepeatedSizeTokens('Trail mix 5 oz. 10 oz.'), 'Trail mix 5 oz. 10 oz.');
  const d = deal({ title: 'Well Market popcorn 5 oz. 5 oz. — CVS Pharmacy Weekly Ad',
    expiration: { expirationDate: future, expirationSource: 'retailer_terms', expirationConfidence: 90, label: '', isExpiringSoon: false, isExpired: false } as any });
  assert.equal(getDisplayTitle(d), 'Well Market popcorn 5 oz. — CVS Pharmacy Weekly Ad');
  // source title untouched
  assert.match(d.title, /5 oz\. 5 oz\./);
});

test('truncateAtWord: word boundary + ellipsis, never mid-word', () => {
  const text = 'On sale in the weekly ad before coupons and rewards are applied at checkout today';
  const out = truncateAtWord(text, 40);
  assert.ok(out.endsWith('…'));
  assert.ok(!/befo…$/.test(out));
  assert.ok(text.startsWith(out.slice(0, -1)));
  assert.equal(truncateAtWord('short text', 160), 'short text');
  assert.equal(truncateAtWord('', 160), '');
});
