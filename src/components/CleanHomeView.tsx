import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  Store as StoreIcon,
  Tag,
  Sparkles,
  ArrowUpDown,
  Search,
  X,
  Gift,
  TrendingDown
} from 'lucide-react';
import { Deal, Store, SupportedCurrency } from '../types';
import { CouponCard } from './CouponCard';
import { DealCardSkeleton } from './DealCardSkeleton';
import { isDealExpiredNow } from '../utils/seo';
import { countDealsForStore, isVerifiedFreeCheckout, priceDeal, rankByTrueNet } from './dealTruth';
import { getStoreLogoPath } from '../utils/storeLogos';

// How many cards the homepage shows per section before the "see all" link.
// The section header always states the true total ("Showing 6 of 103"), so
// a capped grid never reads as the whole list.
const HOMEPAGE_SECTION_SHOWN = 6;

interface CleanHomeViewProps {
  deals: Deal[];
  stores: Store[];
  currency: SupportedCurrency;
  savedDealIds: Set<string>;
  isLoading?: boolean;
  /** Full-set load failed after retries: show couldn't-load, not empty. */
  loadFailed?: boolean;
  onRetryLoad?: () => void;
  onToggleSaveDeal: (dealId: string) => void;
  onOpenDetails: (deal: Deal) => void;
  onOpenAddToList?: (deal: Deal) => void;
  onVote?: (dealId: string, type: 'works' | 'doesnt_work') => void;
  onHideDeal: (deal: Deal) => void;
  onReportDeal: (deal: Deal) => void;
  onTriggerConfirmation?: (deal: Deal) => void;
  onNavigateTab: (tab: any, query?: string) => void;
  onSelectStore: (storeName: string) => void;
  onDealsUpdated?: (freshDeals: Deal[]) => void;
  onQuickDealSearch?: (query: string) => void;
  onSelectCategory?: (category: string) => void;
  onNotify?: (message: string) => void;
}

const FEATURED_STORE_NAMES = [
  'CVS Pharmacy',
  'Walgreens',
  'Target',
  'Walmart',
  'Dollar General',
  'Amazon',
  'Best Buy',
  'Home Depot'
];

const QUICK_FILTER_CHIPS = [
  { label: 'All Trending', query: '' },
  { label: 'CVS Pharmacy', query: 'CVS' },
  { label: 'Walgreens', query: 'Walgreens' },
  { label: 'Target', query: 'Target' },
  { label: 'Walmart', query: 'Walmart' },
  { label: 'Dollar General', query: 'Dollar General' },
  { label: 'Toothpaste & Oral Care', query: 'Colgate' },
  { label: 'Laundry', query: 'Gain' }
];

const POPULAR_PRICE_SEARCHES = [
  'Transmission Fluid',
  '5W-30 Full Synthetic Oil',
  'Paper Towels',
  'Dog Food',
  'Nike Air Max 270',
  'PS5',
  'Moog K7401'
];

export const CleanHomeView: React.FC<CleanHomeViewProps> = ({
  deals,
  stores,
  currency,
  savedDealIds,
  isLoading = false,
  loadFailed = false,
  onRetryLoad,
  onToggleSaveDeal,
  onOpenDetails,
  onOpenAddToList,
  onVote,
  onHideDeal,
  onReportDeal,
  onTriggerConfirmation,
  onNavigateTab,
  onSelectStore,
  onDealsUpdated,
  onQuickDealSearch,
  onSelectCategory,
  onNotify
}) => {
  const [instantQuery, setInstantQuery] = useState('');
  const [quickPriceQuery, setQuickPriceQuery] = useState('');
  // Homepage is category-click only: no deal items render until the
  // shopper picks a category (or searches / picks a store).
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Instant search matches across the FULL deal set (not a capped feed):
  // the caller passes the unfiltered list as `deals`, so the count below is
  // the true match count. Only the grid is capped, and the header says so.
  const instantMatches = useMemo(() => {
    const q = instantQuery.trim().toLowerCase();
    if (!q) return [];
    return deals.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.storeName.toLowerCase().includes(q) ||
        (d.category && d.category.toLowerCase().includes(q)) ||
        (d.description && d.description.toLowerCase().includes(q)) ||
        (d.code && d.code.toLowerCase().includes(q))
    );
  }, [deals, instantQuery]);

  const shownInstantMatches = instantMatches.slice(0, HOMEPAGE_SECTION_SHOWN);

  // Live (non-expired) deals only — dead deals never shown as live.
  const liveDeals = useMemo(
    () => deals.filter((d) => !isDealExpiredNow(d)),
    [deals]
  );

  // Category cards with counts from the SAME deals array the grid below
  // renders, so a count can never disagree with its list. "Freebies" is
  // a category too: truly $0.00 at checkout today, nothing else.
  const FREE_CATEGORY = 'Freebies — free & free-after-rewards';
  const isFreeOffer = (d: Deal) =>
    isVerifiedFreeCheckout(d) ||
    (d.freeClassification === '$0_FREE' && ((d as any).checkoutToday === 0 || d.currentPrice === 0)) ||
    d.freeClassification === 'FREE_AFTER_REWARDS' ||
    d.freeClassification === 'FREE_SAMPLE' ||
    d.freeClassification === 'FREE_TRIAL' ||
    d.freeClassification === 'FREE_WITH_PURCHASE';
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of liveDeals) {
      const cat = (d.category || 'Other').trim() || 'Other';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const list = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const freeCount = liveDeals.filter(isFreeOffer).length;
    return [{ name: FREE_CATEGORY, count: freeCount }, ...list];
  }, [liveDeals]);

  const categoryDeals = useMemo(() => {
    if (!selectedCategory) return [];
    const pool =
      selectedCategory === FREE_CATEGORY
        ? liveDeals.filter(isFreeOffer)
        : liveDeals.filter(
            (d) => ((d.category || 'Other').trim() || 'Other') === selectedCategory
          );
    const priced: { deal: Deal; pricing: ReturnType<typeof priceDeal> }[] =
      pool.map((deal) => ({ deal, pricing: priceDeal(deal) }));
    const withPrice = priced.filter(
      (x) => x.pricing.trueNet !== undefined && x.pricing.checkoutToday !== undefined
    );
    const withoutPrice = priced.filter(
      (x) => x.pricing.trueNet === undefined || x.pricing.checkoutToday === undefined
    );
    return [
      ...rankByTrueNet(withPrice, (x) => ({
        trueNetCost: x.pricing.trueNet as number,
        checkoutToday: x.pricing.checkoutToday as number,
      })),
      ...withoutPrice,
    ].map((x) => x.deal);
  }, [liveDeals, selectedCategory]);

  const shownCategoryDeals = categoryDeals.slice(0, 12);

  // While the first load is still in flight the sections show skeletons,
  // not empty states — and the headers must not claim "no deals" before
  // the data has arrived either. `deals` is the unfiltered set, so once
  // it is non-empty a zero-length section is a real empty state.
  const loadingSections = isLoading && deals.length === 0;
  // First paint: category taxonomy renders immediately (counts fill in
  // when the feed lands) instead of hanging on "Loading categories…".
  const FALLBACK_CATEGORIES = [
    FREE_CATEGORY, 'Weekly Ad', 'Weekly Ad Matchups', 'Freebies',
    'Grocery', 'Household', 'Health & Beauty', 'Electronics & Computers',
    'Retail & Electronics', 'General',
  ].map((name) => ({ name, count: -1 }));
  const shownCategories = categories.length > 1 ? categories : FALLBACK_CATEGORIES;

  // Real live deal counts per featured store (zero fabricated random counts)
  const popularStores = useMemo(() => {
    return FEATURED_STORE_NAMES.map((name) => {
      const lower = name.toLowerCase();
      const matched = stores.find(
        (s) =>
          s.name.toLowerCase() === lower ||
          s.name.toLowerCase().includes(lower) ||
          lower.includes(s.name.toLowerCase())
      );
      // Same predicate as StoreDirectory and the store page
      // (countDealsForStore over the same deals array) — CVS and every
      // other store show one identical count everywhere. No name-guessing:
      // an unmatched featured store shows no count rather than a wrong one.
      const liveCount = matched ? countDealsForStore(deals, matched) : 0;

      return {
        name: matched?.name || name,
        logo: getStoreLogoPath(matched) || '',
        dealCount: liveCount
      };
    });
  }, [deals, stores]);

  const handleInstantSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (instantQuery.trim() && onQuickDealSearch) {
      onQuickDealSearch(instantQuery.trim());
    }
  };

  const handlePriceSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigateTab('pricefinder', quickPriceQuery);
  };

  const handleQuickChip = (chip: string) => {
    onNavigateTab('pricefinder', chip);
  };

  return (
    <div id="clean-home-view" className="space-y-10 sm:space-y-12 py-2 max-w-6xl mx-auto">
      {/* 1. 5-SECOND VALUE HOOK: Instant Search + Store Quick Chips */}
      <section className="rounded-3xl bg-gradient-to-b from-[#131a2c] to-[#0e1320] border border-[#222d44] p-6 sm:p-9 shadow-xl">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-[28px] sm:text-5xl font-black text-white tracking-tight leading-[1.14] mb-3">
            Find it. Save it. <span className="whitespace-nowrap text-blue-400">Snag it.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto mb-6">
            Real weekly circulars, verified coupon stacks, and working promo codes. Browse and copy instantly — no account required.
          </p>

          {/* Instant Store & Deal Search Bar */}
          <form onSubmit={handleInstantSearchSubmit} className="relative flex items-center max-w-2xl mx-auto mb-4">
            <Search className="w-5 h-5 text-blue-400 absolute left-4 pointer-events-none" />
            <input
              id="home-instant-search"
              type="text"
              value={instantQuery}
              onChange={(e) => setInstantQuery(e.target.value)}
              placeholder="Search stores, items, or promo codes (e.g. CVS, Colgate, Gain, Walmart)..."
              className="w-full min-h-[52px] pl-12 pr-32 py-3 rounded-2xl bg-[#090d16] border border-[#283553] hover:border-[#394b74] focus:border-blue-500 text-white placeholder-slate-400 text-base font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-colors"
            />
            {instantQuery && (
              <button
                type="button"
                onClick={() => setInstantQuery('')}
                aria-label="Clear quick search"
                className="absolute right-[104px] p-2 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 min-h-[40px] px-4 sm:px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow transition-all active:scale-95"
            >
              Find Deals
            </button>
          </form>

          {/* Instant Filter Chips */}
          <div className="flex items-center justify-start sm:flex-wrap sm:justify-center gap-2 overflow-x-auto sm:overflow-visible pb-1 no-scrollbar">
            {QUICK_FILTER_CHIPS.map((chip) => {
              const active = instantQuery.trim().toLowerCase() === chip.query.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setInstantQuery(chip.query)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-sm font-semibold whitespace-nowrap transition-all active:scale-95 shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-950/60'
                      : 'bg-[#141c2f] hover:bg-[#1b2640] text-slate-200 border-[#25324e] hover:border-[#364972]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. INSTANT SEARCH RESULTS — only while the hero search has a query.
          The grid is capped at 6, but the header always states the true match
          count and links to the full list, so a partial first screen never
          reads as the whole result set. */}
      {instantQuery.trim() && (
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 pb-3 border-b border-[#1d263b]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-400/30">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Instant Matches for &ldquo;{instantQuery.trim()}&rdquo;
                </h2>
                <p className="text-sm text-slate-400 mt-0.5">
                  {instantMatches.length === 0
                    ? 'No matching offers — try a broader store name like CVS, Walgreens, or Target.'
                    : instantMatches.length > shownInstantMatches.length
                      ? `Showing ${shownInstantMatches.length} of ${instantMatches.length} matching offers`
                      : `${instantMatches.length} matching ${instantMatches.length === 1 ? 'offer' : 'offers'} ready to copy & shop`}
                </p>
              </div>
            </div>

            {instantMatches.length > 0 && (
              <button
                type="button"
                onClick={() => onQuickDealSearch?.(instantQuery.trim())}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141b2d] hover:bg-[#1c2640] border border-[#24314e] text-sm font-bold text-blue-300 hover:text-white flex items-center gap-1.5 transition-all self-start sm:self-auto group"
              >
                <span>See all {instantMatches.length} deals</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>

          {isLoading && deals.length === 0 ? (
            <DealCardSkeleton count={4} columns={2} />
          ) : instantMatches.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
              <Tag className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-1">
                No active deals match &ldquo;{instantQuery}&rdquo;
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto mb-5">
                Try a broader store name like CVS, Walgreens, or Target — or check our Verified Promo Codes tab.
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setInstantQuery('')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors"
                >
                  Clear Search
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('promocodes')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2b3b5e] text-slate-200 text-sm font-bold transition-colors"
                >
                  Browse Promo Codes
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
              {shownInstantMatches.map((deal) => (
                <CouponCard
                  key={deal.id}
                  deal={deal}
                  isSaved={savedDealIds.has(deal.id)}
                  currency={currency}
                  onToggleSave={onToggleSaveDeal}
                  onOpenDetails={onOpenDetails}
                  onOpenAddToList={onOpenAddToList}
                  onVote={onVote}
                  onTriggerConfirmation={onTriggerConfirmation}
                  onHideDeal={onHideDeal}
                  onReportDeal={onReportDeal}
                  onNotify={onNotify}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2a. CATEGORIES — click a category, then items appear.
          Nothing is dumped on the homepage before a selection. */}
      <section>
        <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#1d263b]">
          <div className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-400/30">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Browse by Category
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              {loadingSections
                ? 'Live counts loading — categories are ready to pick.'
                : 'Pick a category to see its live deals, cheapest true net first.'}
            </p>
          </div>
        </div>

        {loadFailed && liveDeals.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
            <Tag className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">Couldn&rsquo;t load deals</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto mb-5">
              The deal feed didn&rsquo;t respond. That&rsquo;s a load failure, not an empty feed — retry in a moment.
            </p>
            {onRetryLoad && (
              <button
                type="button"
                onClick={onRetryLoad}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors"
              >
                Retry loading deals
              </button>
            )}
          </div>
        ) : categories.length <= 1 && liveDeals.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
            <Tag className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">No live deals right now</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Categories appear here when live, dated deals are in the feed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {shownCategories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCategory(active ? null : cat.name)}
                  className={`snagz-card p-4 rounded-2xl text-left active:scale-[0.98] border ${
                    active ? 'border-blue-400/60 bg-blue-950/40' : 'border-transparent'
                  }`}
                  aria-pressed={active}
                >
                  <div className="text-sm sm:text-base font-bold text-white leading-snug">
                    {cat.name}
                  </div>
                  <div className="text-xs text-slate-400 font-medium mt-1">
                    {cat.count < 0 ? 'live count loading…' : `${cat.count} live ${cat.count === 1 ? 'deal' : 'deals'}`}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selectedCategory && (
          <div className="mt-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 pb-3 border-b border-[#1d263b]">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {selectedCategory}
                </h3>
                <p className="text-sm text-slate-400 mt-0.5">
                  {categoryDeals.length === 0
                    ? 'No live deals in this category right now.'
                    : categoryDeals.length > shownCategoryDeals.length
                      ? `Showing ${shownCategoryDeals.length} of ${categoryDeals.length} live deals, cheapest true net first`
                      : `${categoryDeals.length} live ${categoryDeals.length === 1 ? 'deal' : 'deals'}, cheapest true net first`}
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141b2d] hover:bg-[#1c2640] border border-[#24314e] text-sm font-bold text-slate-200"
                >
                  Clear category
                </button>
                {selectedCategory !== FREE_CATEGORY && onSelectCategory && (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(selectedCategory)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141b2d] hover:bg-[#1c2640] border border-[#24314e] text-sm font-bold text-blue-300 hover:text-white flex items-center gap-1.5"
                  >
                    <span>See all in Deals</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                {selectedCategory === FREE_CATEGORY && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('free')}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141b2d] hover:bg-[#1c2640] border border-[#24314e] text-sm font-bold text-blue-300 hover:text-white flex items-center gap-1.5"
                  >
                    <span>See all free offers</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            {categoryDeals.length === 0 ? (
              <div className="p-10 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
                <Gift className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">
                  Nothing live here right now
                </h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  {selectedCategory === FREE_CATEGORY
                    ? 'No verified $0.00-at-checkout deals right now. A deal that pays today and earns back later is not listed as free.'
                    : 'Check another category, or come back when the next weekly ads land.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {shownCategoryDeals.map((deal) => (
                  <CouponCard
                    key={deal.id}
                    deal={deal}
                    isSaved={savedDealIds.has(deal.id)}
                    currency={currency}
                    onToggleSave={onToggleSaveDeal}
                    onOpenDetails={onOpenDetails}
                    onOpenAddToList={onOpenAddToList}
                    onVote={onVote}
                    onTriggerConfirmation={onTriggerConfirmation}
                    onHideDeal={onHideDeal}
                    onReportDeal={onReportDeal}
                    onNotify={onNotify}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. POPULAR STORES (Real Live Deal Counts) */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-5 pb-3 border-b border-[#1d263b]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-400/30">
              <StoreIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Popular Stores
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Jump straight to active offers at major retailers
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('stores')}
            className="text-sm font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors group"
          >
            <span>All Stores</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
          {popularStores.map((store) => (
            <button
              key={store.name}
              type="button"
              onClick={() => onSelectStore(store.name)}
              className="snagz-card group p-4 rounded-2xl flex items-center gap-3.5 text-left active:scale-[0.98]"
            >
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-white border border-[#24304a] p-1.5 flex items-center justify-center shrink-0">
                {store.logo ? (
                  <img
                    src={store.logo}
                    alt={store.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-contain rounded"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <span className="text-sm font-black text-blue-600">
                    {store.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm sm:text-base font-bold text-white group-hover:text-blue-300 truncate transition-colors">
                  {store.name}
                </div>
                <div className="text-xs text-slate-400 font-medium mt-0.5">
                  {store.dealCount > 0
                    ? `${store.dealCount} active ${store.dealCount === 1 ? 'deal' : 'deals'}`
                    : 'Browse store'}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. UNIVERSAL PRICE FINDER ENTRY */}
      <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#121a2e] via-[#0f1525] to-[#131b2f] border border-[#28385a] shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-1.5">
              <ArrowUpDown className="w-4 h-4 text-sky-400" />
              <span>Universal Price Finder</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Compare Retailers Before You Buy
            </h3>
            <p className="text-sm sm:text-base text-slate-300 mt-1 max-w-2xl">
              Search a product name, part number, or UPC to compare prices, shipping, and unit cost across major retailers.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('pricefinder')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center gap-2 self-start md:self-center shadow-lg shadow-blue-950/60 transition-all active:scale-95 shrink-0"
          >
            <span>Open Price Finder</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handlePriceSearch} className="relative flex items-center mb-4">
          <Search className="w-5 h-5 text-blue-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={quickPriceQuery}
            onChange={(e) => setQuickPriceQuery(e.target.value)}
            placeholder="Search product name, model number, or UPC..."
            className="w-full min-h-[48px] pl-12 pr-28 py-3 rounded-2xl bg-[#090d16] border border-[#25324e] focus:border-blue-500 text-white placeholder-slate-400 text-sm sm:text-base font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <button
            type="submit"
            className="absolute right-2 min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-all active:scale-95"
          >
            Compare
          </button>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <span className="text-xs font-semibold text-slate-400 whitespace-nowrap flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" /> Try:
          </span>
          {POPULAR_PRICE_SEARCHES.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleQuickChip(chip)}
              className="min-h-[34px] text-xs sm:text-sm px-3 py-1 rounded-full bg-[#162036] hover:bg-blue-600/25 text-slate-200 hover:text-white border border-[#273654] hover:border-blue-400/50 whitespace-nowrap transition-all font-medium"
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      {/* 6. PROMO CODES CTA */}
      <section className="p-6 rounded-2xl bg-[#101625] border border-[#222d44] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-white">
              Need an Online Checkout Code?
            </h3>
            <p className="text-sm text-slate-400 mt-0.5">
              One-click Copy &amp; Shop promo codes with clear terms and expiration dates.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('promocodes')}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#182238] hover:bg-blue-600 text-white text-sm font-bold border border-[#2b3b5e] hover:border-blue-500 transition-all whitespace-nowrap active:scale-95"
        >
          View Promo Codes →
        </button>
      </section>
    </div>
  );
};
