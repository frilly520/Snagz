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
