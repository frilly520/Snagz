/**
 * Stage 2 math-core tests. Run: npm run test:math
 * (tsx --test server/stackMath.test.ts)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAndPriceStack, rankByTrueNet } from './stackMath';
import { computeDealSavingsRecipe } from './couponStackingEngine';
import { normalizeListingPricing, computeDealScoreAndAdvisor } from './priceComparison';

const NOW = '2026-12-29T12:00:00Z';

test('threshold not met: reward excluded, checkout unchanged', () => {
  const priced = validateAndPriceStack({
    saleTotal: 12, quantity: 2, now: NOW,
    rewards: [{ name: '$10 ExtraBucks', kind: 'STORE_REWARD', amount: 10 }],
    threshold: { type: 'SPEND', amount: 30 },
  });
  assert.equal(priced.checkoutToday, 12);
  assert.equal(priced.delayedStoreRewards, 0);
  assert.equal(priced.trueNetCost, 12);
  assert.equal(priced.thresholdMet, false);
  assert.equal(priced.rejectedRewards.length, 1);
});

test('threshold met pre-coupon: reward counts as delayed value', () => {
  const priced = validateAndPriceStack({
    saleTotal: 30, quantity: 3, now: NOW,
    coupons: [{ title: '$5 mfr', couponClass: 'MANUFACTURER', amount: 5 }],
    rewards: [{ name: '$10 ExtraBucks', kind: 'STORE_REWARD', amount: 10 }],
    threshold: { type: 'SPEND', amount: 30 },
  });
  assert.equal(priced.checkoutToday, 25);
  assert.equal(priced.delayedValue, 10);
  assert.equal(priced.trueNetCost, 15);
});

test('expired coupon rejected', () => {
  const priced = validateAndPriceStack({
    saleTotal: 10, quantity: 1, now: NOW,
    coupons: [
      { title: 'old $5', couponClass: 'MANUFACTURER', amount: 5, expiresAt: '2026-12-01' },
      { title: 'live $2', couponClass: 'STORE', amount: 2, expiresAt: '2027-01-15' },
    ],
  });
  assert.equal(priced.checkoutToday, 8);
  assert.equal(priced.rejectedCoupons.length, 1);
  assert.match(priced.rejectedCoupons[0].reason, /expired/);
});

test('duplicate manufacturer coupons: 1 per unit limit', () => {
  const one = validateAndPriceStack({
    saleTotal: 10, quantity: 1, now: NOW,
    coupons: [
      { title: 'mfr A $3', couponClass: 'MANUFACTURER', amount: 3 },
      { title: 'mfr B $3', couponClass: 'MANUFACTURER', amount: 3 },
      { title: 'store $1', couponClass: 'STORE', amount: 1 },
    ],
  });
  assert.equal(one.checkoutToday, 6); // 10 - 3 - 1, second mfr rejected
  assert.equal(one.rejectedCoupons.length, 1);

  const twoUnits = validateAndPriceStack({
    saleTotal: 20, quantity: 2, now: NOW,
    coupons: [
      { title: 'mfr A $3', couponClass: 'MANUFACTURER', amount: 3 },
      { title: 'mfr B $3', couponClass: 'MANUFACTURER', amount: 3 },
    ],
  });
  assert.equal(twoUnits.checkoutToday, 14); // both allowed, 1 per unit
});

test('percent-off applies to remainder, not flat dollars / full price', () => {
  const priced = validateAndPriceStack({
    saleTotal: 10, quantity: 1, now: NOW,
    coupons: [
      { title: '$4 store', couponClass: 'STORE', amount: 4 },
      { title: '50% off', couponClass: 'PERCENT_OFF', percent: 50 },
    ],
  });
  assert.equal(priced.checkoutToday, 3); // 10 - 4 = 6, 50% of 6 = 3
});

test('delayed rewards do not reduce checkoutToday', () => {
  const priced = validateAndPriceStack({
    saleTotal: 6, quantity: 1, now: NOW,
    coupons: [{ title: '$2 mfr', couponClass: 'MANUFACTURER', amount: 2 }],
    rewards: [
      { name: '$4 ExtraBucks', kind: 'STORE_REWARD', amount: 4 },
      { name: 'Ibotta', kind: 'RECEIPT_REBATE', amount: 1.5, status: 'ACTIVE' },
    ],
  });
  assert.equal(priced.checkoutToday, 4);
  assert.equal(priced.delayedStoreRewards, 4);
  assert.equal(priced.delayedReceiptRebates, 1.5);
  assert.equal(priced.trueNetCost, -1.5); // moneymaker, but pay $4 today
});

test('PENDING rebate excluded; points are not dollars', () => {
  const priced = validateAndPriceStack({
    saleTotal: 10, quantity: 1, now: NOW,
    rewards: [
      { name: 'Ibotta pending', kind: 'RECEIPT_REBATE', amount: 5, status: 'PENDING' },
      { name: 'Fetch points', kind: 'POINTS', amount: 5000 },
    ],
  });
  assert.equal(priced.delayedReceiptRebates, 0);
  assert.equal(priced.delayedStoreRewards, 5); // 5000 pts / 1000 = $5
  assert.equal(priced.checkoutToday, 10);
});

test('promo code voids portal cashback, with warning', () => {
  const priced = validateAndPriceStack({
    saleTotal: 100, quantity: 1, now: NOW,
    coupons: [{ title: 'SAVE10', couponClass: 'PROMO_CODE', percent: 10 }],
    rewards: [{ name: 'Rakuten', kind: 'CASHBACK_PORTAL', amount: 0, percentOfCheckout: 5 }],
  });
  assert.equal(priced.checkoutToday, 90);
  assert.equal(priced.delayedPortalCashback, 0);
  assert.ok(priced.warnings.some(w => /void/i.test(w)));

  const noCode = validateAndPriceStack({
    saleTotal: 100, quantity: 1, now: NOW,
    rewards: [{ name: 'Rakuten', kind: 'CASHBACK_PORTAL', amount: 0, percentOfCheckout: 5 }],
  });
  assert.equal(noCode.delayedPortalCashback, 5);
  assert.equal(noCode.trueNetCost, 95);
});

test('rankByTrueNet sorts by true net, then checkout', () => {
  const ranked = rankByTrueNet(
    [
      { id: 'a', trueNetCost: 5, checkoutToday: 5 },
      { id: 'b', trueNetCost: -1, checkoutToday: 9 },
      { id: 'c', trueNetCost: 5, checkoutToday: 3 },
    ],
    x => x
  );
  assert.deepEqual(ranked.map(r => r.id), ['b', 'c', 'a']);
});

test('engine: recipe separates checkout from delayed value', () => {
  const recipe = computeDealSavingsRecipe({
    whatToBuy: '2x toothpaste',
    quantityRequired: 2,
    regularUnitPrice: 4,
    saleUnitPrice: 4,
    coupons: [{
      title: '$2 off 2 digital', type: 'MANUFACTURER', discountAmount: 2,
      clipRequired: true, source: 'Manufacturer Digital',
    }],
    rewards: [{
      name: '$5 ExtraBucks', type: 'EXTRABUCKS', amount: 5,
      timing: 'EARNED_FOR_NEXT_TRANSACTION', rollingAllowed: true,
    }],
    cashbackRebates: [{
      provider: 'Ibotta', amount: 1, type: 'RECEIPT_SCAN',
      submissionRequirement: 'scan receipt', verificationStatus: 'PENDING',
    }],
    storeName: 'CVS Pharmacy',
  });
  assert.equal(recipe.outOfPocketToday, 6);
  assert.equal(recipe.checkoutToday, 6);
  assert.equal(recipe.totalRewardsEarned, 5);
  assert.equal(recipe.totalCashbackRebates, 0); // PENDING excluded
  assert.equal(recipe.effectiveNetCost, 1);
  assert.equal(recipe.trueNetCost, 1);
  assert.equal(recipe.isMoneyMaker, false);
});

test('price comparison: unknown shipping is not $0, rebate is delayed', () => {
  const base: any = {
    id: '1', retailerId: 'r', retailerName: 'Store', retailerDomain: 'x.com',
    retailerLogo: '', directUrl: '', sellerType: 'RETAILER', sellerName: 'Store',
    condition: 'NEW', itemPrice: 10, requiredFees: 0, couponDiscount: 1,
    rebateDiscount: 3, lastChecked: NOW, lastCheckedTimestamp: 0,
  };
  const unknown = normalizeListingPricing({ ...base, shippingPrice: null });
  assert.equal(unknown.shippingPrice, null);
  assert.equal(unknown.estimatedTotal, null);
  assert.equal(unknown.trueNetTotal, null);

  const known = normalizeListingPricing({ ...base, shippingPrice: 2 });
  assert.equal(known.checkoutTotal, 11); // 10 + 2 - 1 coupon; rebate excluded
  assert.equal(known.estimatedTotal, 11);
  assert.equal(known.delayedRebate, 3);
  assert.equal(known.trueNetTotal, 8);
});

test('price comparison: no history means FAIR, never fabricated Good Deal', () => {
  const listing: any = {
    id: '1', retailerId: 'r', retailerName: 'Store', retailerDomain: 'x.com',
    retailerLogo: '', directUrl: '', sellerType: 'RETAILER', sellerName: 'Store',
    condition: 'NEW', itemPrice: 10, shippingPrice: 0, requiredFees: 0,
    couponDiscount: 0, rebateDiscount: 0, estimatedTotal: 10,
    lastChecked: NOW, lastCheckedTimestamp: 0,
  };
  const product: any = {
    id: 'p', title: 'Widget', listings: [listing], cheapestListing: listing,
  };
  const scored = computeDealScoreAndAdvisor(product);
  assert.equal(scored.dealScore.rating, 'FAIR_PRICE');
  assert.equal(scored.dealScore.historyConfidence, 'INSUFFICIENT');
  assert.equal(scored.aiAdvisor.isGoodDeal, false);
});
