import React, { useState } from 'react';
import { 
  Store as StoreIcon, 
  Search, 
  Heart, 
  ExternalLink, 
  Layers, 
  ShieldCheck, 
  ArrowLeft,
  DollarSign,
  TrendingUp,
  Tag,
  Gift,
  MapPin,
  Calendar,
  Sparkles,
  ShoppingBag,
  CheckCircle2,
  Filter
} from 'lucide-react';
import { Store, Deal, RetailerCategory, SupportedCurrency } from '../types';
import { CouponCard } from './CouponCard';
import { getStoreLogoPath } from '../utils/storeLogos';
import { countDealsForStore, dealBelongsToStore } from './dealTruth';

interface StoreDirectoryProps {
  stores: Store[];
  deals: Deal[];
  savedDealIds: Set<string>;
  currency?: SupportedCurrency;
  onToggleSaveDeal: (dealId: string) => void;
  onToggleFollowStore: (storeId: string) => void;
  onOpenDetails: (deal: Deal) => void;
  onOpenAddToList: (deal: Deal) => void;
  onVote: (dealId: string, type: 'works' | 'doesnt_work') => void;
  onHideDeal?: (deal: Deal) => void;
  onReportDeal?: (deal: Deal) => void;
  onTriggerConfirmation?: (deal: Deal) => void;
  onNotify?: (message: string) => void;
  initialSelectedStoreId?: string | null;
  onClearInitialStore?: () => void;
}

const RETAILER_CATEGORIES: { id: string; label: string; icon: string }[] = [
  { id: 'ALL', label: 'All Stores', icon: '🏪' },
  { id: 'GROCERY', label: 'Grocery Stores', icon: '🥦' },
  { id: 'PHARMACY / HEALTH', label: 'Pharmacies & Health', icon: '💊' },
  { id: 'GENERAL RETAIL', label: 'Everyday & Dollar Stores', icon: '🛒' },
  { id: 'HOME IMPROVEMENT', label: 'Hardware & Home', icon: '🔨' },
  { id: 'AUTOMOTIVE', label: 'Auto Parts & Supplies', icon: '🚗' },
  { id: 'OFFICE / SCHOOL', label: 'Office & School', icon: '📎' },
  { id: 'RESTAURANTS / FOOD', label: 'Restaurants & Dining', icon: '🍕' },
  { id: 'PET', label: 'Pet Supplies', icon: '🐾' },
  { id: 'GAS / CONVENIENCE', label: 'Gas & Convenience', icon: '⛽' },
  { id: 'ELECTRONICS', label: 'Electronics', icon: '💻' },
  { id: 'CLOTHING', label: 'Apparel & Department', icon: '👕' },
  { id: 'BEAUTY', label: 'Beauty & Wellness', icon: '✨' },
];

export const StoreDirectory: React.FC<StoreDirectoryProps> = ({
  stores,
  deals,
  savedDealIds,
  currency = 'USD',
  onToggleSaveDeal,
  onToggleFollowStore,
  onOpenDetails,
  onOpenAddToList,
  onVote,
  onHideDeal,
  onReportDeal,
  onTriggerConfirmation,
  onNotify,
  initialSelectedStoreId,
  onClearInitialStore
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [weeklyAdOnly, setWeeklyAdOnly] = useState(false);
  const [stackingOnly, setStackingOnly] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(initialSelectedStoreId || null);
  const [storeDealTypeFilter, setStoreDealTypeFilter] = useState<string>('ALL');

  // Filter stores
  const filteredStores = stores.filter(s => {
    // Search query
    const matchQuery = !searchQuery.trim() || 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.popularDiscountText && s.popularDiscountText.toLowerCase().includes(searchQuery.toLowerCase()));

    // Category filter
    const matchCategory = selectedCategory === 'ALL' || 
      s.retailerCategory === selectedCategory || 
      s.category.toLowerCase().includes(selectedCategory.toLowerCase().split('/')[0].trim().toLowerCase());

    // Feature toggles
    const matchWeeklyAd = !weeklyAdOnly || s.hasWeeklyAd || (s.weeklyAdCount && s.weeklyAdCount > 0);
    const matchStacking = !stackingOnly || s.allowsStacking;

    return matchQuery && matchCategory && matchWeeklyAd && matchStacking;
  });

  const selectedStore = stores.find(s => s.id === selectedStoreId);
  const allStoreDeals = selectedStore ? deals.filter(d => dealBelongsToStore(d, selectedStore)) : [];

  // Live count for the directory cards: count the deals actually loaded for
  // this store, with the exact same predicate the detail view above uses.
  // The old code showed store.dealCount — a static number baked into the
  // store record (falling back to 8) — so a card could claim "54 Active Deals"
  // while the detail view was empty.
  const liveDealCount = (store: Store) => countDealsForStore(deals, store);
  
  // One predicate for the deal-type sub-tabs, shared by the tab counts and
  // the filtered grid below, so the counts and the list can never disagree.
  const matchesStoreDealType = (d: Deal, type: string): boolean => {
    if (type === 'ALL') return true;
    // 'WEEKLY_AD_ITEM' / 'STORE_REWARDS' are not in the DealType union, but
    // the live API data can carry them, so compare as plain strings.
    if (type === 'WEEKLY_AD') return Boolean(d.isWeeklyAdDeal || d.weeklyAdInfo || (d.dealType as string) === 'WEEKLY_AD_ITEM');
    if (type === 'DIGITAL_COUPON') return d.dealType === 'DIGITAL_COUPON' || Boolean(d.code);
    if (type === 'REWARDS') return (d.dealType as string) === 'STORE_REWARDS' || Boolean(d.loyaltyRequired);
    if (type === 'CLEARANCE') return d.dealType === 'CLEARANCE';
    return true;
  };

  const selectedStoreDeals = allStoreDeals.filter((d) => matchesStoreDealType(d, storeDealTypeFilter));

  // If a store profile is selected:
  if (selectedStore) {
    return (
      <div className="space-y-6">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => {
            setSelectedStoreId(null);
            if (onClearInitialStore) onClearInitialStore();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141926] hover:bg-[#1a2133] border border-[#222b3e] text-xs font-semibold text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Stores</span>
        </button>

        {/* Store Header Banner */}
        <div className="p-5 sm:p-6 rounded-xl bg-[#121624] border border-[#222b3e]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-[#222b3e] p-1.5 flex items-center justify-center shrink-0">
                {getStoreLogoPath(selectedStore) ? (
                  <img
                    src={getStoreLogoPath(selectedStore)}
                    alt={selectedStore.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded"
                  />
                ) : (
                  <span className="text-lg font-black text-blue-600">
                    {selectedStore.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold text-white">{selectedStore.name}</h1>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#141926] text-slate-300 border border-[#222b3e]">
                    {selectedStore.retailerCategory || selectedStore.category}
                  </span>
                  <a
                    href={`https://${selectedStore.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-400 hover:text-blue-400 flex items-center gap-1 font-mono"
                  >
                    <span>{selectedStore.domain}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs text-slate-400 mt-1 max-w-xl">
                  {selectedStore.description}
                </p>
                {selectedStore.loyaltyProgramPerk && (
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-blue-400">
                    <Gift className="w-3.5 h-3.5" />
                    <span><strong>{selectedStore.loyaltyProgramName || 'Rewards'}:</strong> {selectedStore.loyaltyProgramPerk}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Follow button */}
            <button
              type="button"
              onClick={() => onToggleFollowStore(selectedStore.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shrink-0 ${
                selectedStore.isFollowed
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
              }`}
            >
              <Heart className={`w-4 h-4 ${selectedStore.isFollowed ? 'fill-rose-400' : ''}`} />
              <span>{selectedStore.isFollowed ? 'Following Store' : 'Follow Store'}</span>
            </button>
          </div>

          {/* Store Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#1f2638] text-xs">
            <div className="p-3 rounded-lg bg-[#141926] border border-[#222b3e]">
              <span className="text-slate-400 block">Active Verified Deals</span>
              <span className="font-bold text-white text-base mt-0.5 block">{allStoreDeals.length} Deals</span>
            </div>
            <div className="p-3 rounded-lg bg-[#141926] border border-[#222b3e]">
              <span className="text-slate-400 block">Verified Cashback</span>
              <span className="font-bold text-blue-400 text-base mt-0.5 block">
                {selectedStore.cashbackRate ? `+${selectedStore.cashbackRate}% (as listed)` : 'Not stated in data'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#141926] border border-[#222b3e]">
              <span className="text-slate-400 block">Coupon Stacking Policy</span>
              <span className="font-bold text-slate-200 text-base mt-0.5 block">
                {selectedStore.allowsStacking ? 'Stacking Permitted' : '1 Promo Per Order'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#141926] border border-[#222b3e]">
              <span className="text-slate-400 block">Live Deals in Feed</span>
              <span className="font-bold text-blue-400 text-base mt-0.5 block">{allStoreDeals.length} (same count as directory &amp; homepage)</span>
            </div>
          </div>
        </div>

        {/* Store Deal Type Sub-Tabs */}
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#1f2638] pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'ALL', label: `All Deals (${allStoreDeals.length})` },
              { id: 'WEEKLY_AD', label: `Weekly Ad & Circulars (${allStoreDeals.filter((d) => matchesStoreDealType(d, 'WEEKLY_AD')).length})` },
              { id: 'DIGITAL_COUPON', label: `Digital Coupons (${allStoreDeals.filter((d) => matchesStoreDealType(d, 'DIGITAL_COUPON')).length})` },
              { id: 'REWARDS', label: `Store Rewards & Loyalty (${allStoreDeals.filter((d) => matchesStoreDealType(d, 'REWARDS')).length})` },
              { id: 'CLEARANCE', label: `Clearance (${allStoreDeals.filter((d) => matchesStoreDealType(d, 'CLEARANCE')).length})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStoreDealTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  storeDealTypeFilter === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#141926] text-slate-400 hover:text-white border border-[#222b3e]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-400">
            Showing {selectedStoreDeals.length} of {allStoreDeals.length} deals
          </span>
        </div>

        {/* Store Active Deals */}
        <div>
          {selectedStoreDeals.length === 0 ? (
            <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#111726] border border-[#222d44] text-sm text-slate-400 space-y-2.5">
              <ShoppingBag className="w-9 h-9 mx-auto text-slate-500 mb-2" />
              <p className="font-bold text-white text-base">
                No active {storeDealTypeFilter === 'ALL' ? '' : `${storeDealTypeFilter.toLowerCase().replace('_', ' ')} `}deals found for {selectedStore.name}.
              </p>
              <p className="max-w-md mx-auto">
                Switch back to All Deals or check back when the next weekly flyer updates.
              </p>
              {storeDealTypeFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setStoreDealTypeFilter('ALL')}
                  className="mt-2 min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors"
                >
                  Show All {selectedStore.name} Deals
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {selectedStoreDeals.map((deal) => (
                <CouponCard
                  key={deal.id}
                  deal={deal}
                  currency={currency}
                  isSaved={savedDealIds.has(deal.id)}
                  onToggleSave={onToggleSaveDeal}
                  onOpenDetails={onOpenDetails}
                  onOpenAddToList={onOpenAddToList}
                  onVote={onVote}
                  onHideDeal={onHideDeal}
                  onReportDeal={onReportDeal}
                  onTriggerConfirmation={onTriggerConfirmation}
                  onNotify={onNotify}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div id="store-directory" className="space-y-6">
        {/* Header with Search and Categories */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Store Directory &amp; Circulars</h1>
            <p className="text-sm text-slate-400 mt-1">
              Weekly ads, digital coupons, and loyalty rewards across grocery, pharmacy, hardware, and everyday retailers.
            </p>
          </div>

          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Walmart, CVS, Target, Kroger..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#111726] border border-[#24304a] text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Sticky Category & Filter Bar */}
        <div className="sticky top-[112px] md:top-[122px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2.5 bg-[#090c14]/95 backdrop-blur-md border-b border-[#1c253a] space-y-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {RETAILER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-[#121829] hover:bg-[#1a243b] text-slate-200 hover:text-white border border-[#24304a]'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap text-xs text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-sky-400" />
              <span>Filters:</span>
            </span>

            <button
              type="button"
              onClick={() => setWeeklyAdOnly(!weeklyAdOnly)}
              className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1.5 ${
                weeklyAdOnly
                  ? 'bg-blue-600/20 text-sky-200 border-blue-400/50'
                  : 'bg-[#121829] border-[#24304a] text-slate-300 hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Weekly Circular</span>
            </button>

            <button
              type="button"
              onClick={() => setStackingOnly(!stackingOnly)}
              className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1.5 ${
                stackingOnly
                  ? 'bg-blue-600/20 text-sky-200 border-blue-400/50'
                  : 'bg-[#121829] border-[#24304a] text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Coupon Stacking</span>
            </button>

            <span className="ml-auto font-mono text-xs text-slate-400">
              {filteredStores.length} stores
            </span>
          </div>
        </div>

        {/* Store Cards Grid */}
        {filteredStores.length === 0 ? (
          <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
            <StoreIcon className="w-11 h-11 text-slate-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">No matching stores</h3>
            <p className="text-sm text-slate-400 mb-4">
              Try clearing your search or category filter to view all supported retailers.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('ALL');
                setWeeklyAdOnly(false);
                setStackingOnly(false);
              }}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"
            >
              Reset Store Filters
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filteredStores.map((store) => (
            <div
              key={store.id}
              onClick={() => setSelectedStoreId(store.id)}
              className="snagz-card p-5 rounded-2xl cursor-pointer group flex flex-col justify-between hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl overflow-hidden bg-white border border-[#24304a] p-1.5 flex items-center justify-center shrink-0">
                      {getStoreLogoPath(store) ? (
                        <img
                          src={getStoreLogoPath(store)}
                          alt={store.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-contain rounded"
                        />
                      ) : (
                        <span className="text-sm font-black text-blue-600">
                          {store.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-white text-base group-hover:text-blue-300 transition-colors truncate">
                        {store.name}
                      </h3>
                      <span className="text-xs text-slate-400 truncate block">{store.domain}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={store.isFollowed ? `Unfollow ${store.name}` : `Follow ${store.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFollowStore(store.id);
                    }}
                    className={`min-w-[36px] min-h-[36px] p-1.5 rounded-xl border transition-colors shrink-0 flex items-center justify-center ${
                      store.isFollowed
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/35'
                        : 'bg-[#172034] text-slate-300 hover:text-white border-[#26334f]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${store.isFollowed ? 'fill-rose-400' : ''}`} />
                  </button>
                </div>

                <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed mb-3.5">
                  {store.description}
                </p>

                {/* Tags and Perks */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {store.hasWeeklyAd && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-200 border border-blue-400/30">
                      Weekly Ad
                    </span>
                  )}
                  {store.loyaltyProgramName && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1a243b] text-slate-200 border border-[#2a3858]">
                      {store.loyaltyProgramName}
                    </span>
                  )}
                  {store.allowsStacking && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-200 border border-sky-400/30">
                      Stackable
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#1e283e] flex items-center justify-between text-sm">
                <span className="text-slate-200 font-bold">{liveDealCount(store)} Active Deals</span>
                <span className="text-blue-400 font-bold group-hover:translate-x-0.5 transition-transform">
                  View →
                </span>
              </div>
            </div>
          ))}
        </div>
        )}
    </div>
  );
};
