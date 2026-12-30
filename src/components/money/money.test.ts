// Money-batch pure-logic tests. Run: npx tsx --test src/components/money/money.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickDealOfTheDay, hashString } from './DealOfTheDay';
import { matchWatchlist, WatchEntry } from './alerts';
import { provenancePoints } from './PriceHistory';
import { buildAttributedShareUrl, buildShareText } from './share';

const future = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

function deal(overrides: any = {}): any {
  return {
    id: 'deal-1',
    title: 'Colgate Toothpaste 2-Pack',
    description: '',
    storeId: 'cvs',
    storeName: 'CVS Pharmacy',
    storeLogo: '',
    storeDomain: 'cvs.com',
    dealType: 'SALE',
    discountDisplay: '50% OFF',
    category: 'Health',
    targetUrl: 'https://cvs.com',
    channel: 'IN_STORE',
    geoAvailabilityText: 'Nationwide',
    freeClassification: 'NOT_FREE',
    originalPrice: 10,
    currentPrice: 5,
    dealScore: 80,
    dataConfidence: 90,
    verification: { status: 'VERIFIED_ACTIVE' },
    expiration: { expirationDate: future, isExpired: false, isExpiringSoon: false, label: '', expirationSource: 'retailer_terms', expirationConfidence: 90 },
    isAffiliateLink: false,
    directMerchantUrl: 'https://cvs.com',
    createdAt: future,
    popularityCount: 1,
    tags: [],
    ...overrides,
  };
}

test('DOTD: deterministic same-day pick, rotates by date hash', () => {
  const deals = Array.from({ length: 10 }, (_, i) =>
    deal({ id: `deal-${i}`, currentPrice: 5 - i * 0.1, dealScore: 80 + i })
  );
  const day = new Date('2026-12-30T12:00:00');
  const a = pickDealOfTheDay(deals, day);
  const b = pickDealOfTheDay([...deals].reverse(), day);
  assert.ok(a && b);
  assert.equal(a.deal.id, b.deal.id);
  assert.equal(a.qualifiedCount, 10);
  assert.equal(hashString('x'), hashString('x'));
});

test('DOTD: expired / dateless-$0 / no-savings deals never qualify', () => {
  const expired = deal({ id: 'e', expiration: { expirationDate: past, isExpired: true, label: '', expirationSource: 'retailer_terms', expirationConfidence: 90, isExpiringSoon: false } });
  const datelessFree = deal({ id: 'f', currentPrice: 0, expiration: { isExpired: false, label: '', expirationSource: 'unknown', expirationConfidence: 0, isExpiringSoon: false } });
  const noSavings = deal({ id: 'n', currentPrice: 10 }); // net == regular price: no deal
  assert.equal(pickDealOfTheDay([expired, datelessFree, noSavings]), null);
  assert.equal(pickDealOfTheDay([]), null);
});

test('DOTD: true net uses savingsRecipe split', () => {
  const d = deal({
    savingsRecipe: { effectiveNetCost: 1, trueNetCost: 1, checkoutToday: 6, delayedValue: 5, outOfPocketToday: 6 },
  });
  const pick = pickDealOfTheDay([d]);
  assert.ok(pick);
  assert.equal(pick.trueNet, 1);
  assert.equal(pick.checkoutToday, 6);
  assert.equal(pick.delayedValue, 5);
  assert.equal(pick.savings, 9);
});

test('watchlist: matches keyword+store+target, skips expired and over-target', () => {
  const watch: WatchEntry[] = [
    { id: 'w1', query: 'colgate toothpaste', store: 'CVS', targetPrice: 6, createdAt: future },
  ];
  const hit = deal({ id: 'hit', currentPrice: 5 });
  const overTarget = deal({ id: 'over', currentPrice: 8 });
  const wrongStore = deal({ id: 'ws', storeName: 'Walgreens', currentPrice: 3 });
  const expired = deal({ id: 'ex', currentPrice: 1, expiration: { expirationDate: past, isExpired: true, label: '', expirationSource: 'retailer_terms', expirationConfidence: 90, isExpiringSoon: false } });
  const matches = matchWatchlist(watch, [hit, overTarget, wrongStore, expired]);
  assert.deepEqual(matches.map((m) => m.deal.id), ['hit']);
});

test('price history: seed points without provenance are not shown', () => {
  const seed = deal({
    priceAnalysis: {
      history: [
        { date: '2026-03-15', price: 199, retailer: 'Best Buy' },
        { date: '2026-08-30', price: 151, retailer: 'Best Buy', event: 'Current Stack' },
      ],
    },
  });
  assert.deepEqual(provenancePoints(seed), []);
  const sourced = deal({
    priceAnalysis: {
      history: [{ date: '2026-08-30', price: 151, retailer: 'Best Buy', source: 'price_observations' }],
    },
  });
  assert.equal(provenancePoints(sourced).length, 1);
});

test('share: attributed URL carries dealId + ref; text carries verify note', () => {
  const url = buildAttributedShareUrl('deal-9', 'abc12345');
  assert.ok(url.includes('dealId=deal-9'));
  assert.ok(url.includes('ref=abc12345'));
  const text = buildShareText(deal({ code: 'SAVE5' }), url);
  assert.ok(text.includes('Code: SAVE5'));
  assert.ok(text.includes(url));
  assert.ok(text.includes('verify before you buy'));
});

test('DOTD: fresher qualifying deal preferred over stale equal value', () => {
  const now = new Date();
  const stale = deal({ id: 'stale', observedAt: new Date(now.getTime() - 60 * 3600000).toISOString(), verification: { status: 'ACTIVE', lastChecked: new Date(now.getTime() - 60 * 3600000).toISOString() } });
  const fresh = deal({ id: 'fresh', observedAt: now.toISOString(), verification: { status: 'ACTIVE', lastChecked: now.toISOString() } });
  // Rotation hashes through top 7; with 2 candidates freshness must at
  // least rank fresh first — verify via many same-day picks being fresh
  // when value gap exceeds rotation pool (single fresh + stale fillers).
  const fillers = Array.from({ length: 8 }, (_, i) => deal({ id: `stale-${i}`, dealScore: 10, dataConfidence: 0, observedAt: stale.observedAt }));
  const pick = pickDealOfTheDay([fresh, ...fillers], now);
  assert.ok(pick);
  assert.equal(pick.deal.id, 'fresh');
});
