import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  Copy,
  Check,
  ExternalLink,
  Tag,
  AlertCircle,
  Clock,
  Share2,
  ThumbsUp,
  ThumbsDown,
  X,
  Truck,
  Flame
} from 'lucide-react';
import { PromoCode, PromoCodeCategoryFilter } from '../types';
import { api } from '../services/api';
import { DealCardSkeleton } from './DealCardSkeleton';
import {
  copyToClipboard,
  formatExpirationShort,
  formatPromoShareText,
  isPromoExpiredNow
} from '../utils/seo';

const CATEGORY_FILTERS: PromoCodeCategoryFilter[] = [
  'All',
  '20%+ Off',
  '$ Off',
  'Free Shipping',
  'New Customers',
  'Clearance',
  'Expiring Soon'
];

function safeHostname(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl.replace(/^https?:\/\//, '').split('/')[0];
  }
}

interface PromoCodesViewProps {
  onNotify?: (message: string) => void;
}

export const PromoCodesView: React.FC<PromoCodesViewProps> = ({ onNotify }) => {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [stores, setStores] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PromoCodeCategoryFilter>('All');
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(true);
  const [showExpired, setShowExpired] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [promoVotes, setPromoVotes] = useState<Record<string, 'works' | 'expired'>>({});
  const [selectedPromoForDetails, setSelectedPromoForDetails] = useState<PromoCode | null>(null);
  const [showArchNotice, setShowArchNotice] = useState<boolean>(false);
  const requestSeqRef = useRef(0);

  // Debounce rapid search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close open modals on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPromoForDetails(null);
        setShowArchNotice(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    const loadPromoCodes = async () => {
      setIsLoading(true);
      try {
        const res = await api.getPromoCodes({
          q: debouncedQuery,
          store: selectedStore,
          filter: selectedCategory,
          verifiedOnly
        });
        if (seq !== requestSeqRef.current) return;
        if (res) {
          setPromoCodes(res.promoCodes || []);
          if (res.stores && res.stores.length > 0) {
            setStores(res.stores);
          }
        }
      } catch (err) {
        if (seq === requestSeqRef.current) {
          console.warn('Error fetching promo codes:', err);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    };

    loadPromoCodes();
  }, [debouncedQuery, selectedCategory, selectedStore, verifiedOnly]);

  // Client-side guard so Vercel fast-path quirks never break filters or hide expired status
  const displayedCodes = useMemo(() => {
    let list = [...promoCodes];
    if (verifiedOnly) {
      list = list.filter((p) => p.verificationStatus === 'VERIFIED');
    }
    if (selectedStore !== 'all') {
      const st = selectedStore.toLowerCase();
      list = list.filter(
        (p) =>
          p.storeSlug.toLowerCase() === st ||
          p.storeName.toLowerCase().includes(st)
      );
    }
    if (debouncedQuery) {
      const q = debouncedQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.storeName.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.discount.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.restrictions && p.restrictions.toLowerCase().includes(q))
      );
    }
    if (selectedCategory !== 'All') {
      if (selectedCategory === '20%+ Off') {
        list = list.filter(
          (p) =>
            (p.discountType === 'PERCENT_OFF' || p.discountType === 'CLEARANCE') &&
            (p.discountValue || 0) >= 20
        );
      } else if (selectedCategory === '$ Off') {
        list = list.filter((p) => p.discountType === 'DOLLAR_OFF');
      } else if (selectedCategory === 'Free Shipping') {
        list = list.filter((p) => p.discountType === 'FREE_SHIPPING');
      } else if (selectedCategory === 'New Customers') {
        list = list.filter((p) => p.discountType === 'NEW_CUSTOMER');
      } else if (selectedCategory === 'Clearance') {
        list = list.filter((p) => p.discountType === 'CLEARANCE');
      } else if (selectedCategory === 'Expiring Soon') {
        const soon = Date.now() + 30 * 24 * 60 * 60 * 1000;
        list = list.filter((p) => {
          if (!p.expirationDate) return false;
          const exp = new Date(`${p.expirationDate}T23:59:59Z`).getTime();
          return !Number.isNaN(exp) && exp >= Date.now() && exp <= soon;
        });
      }
    }

    // Sort active codes first, expired codes cleanly grouped after
    const active = list.filter((p) => !isPromoExpiredNow(p));
    const expired = list.filter((p) => isPromoExpiredNow(p));
    return showExpired ? [...active, ...expired] : active;
  }, [promoCodes, verifiedOnly, selectedStore, debouncedQuery, selectedCategory, showExpired]);

  const expiredCount = useMemo(
    () => promoCodes.filter((p) => isPromoExpiredNow(p)).length,
    [promoCodes]
  );

  const handleCopyCode = async (promo: PromoCode, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    await copyToClipboard(promo.code);
    setCopiedCodeId(promo.id);
    onNotify?.(`Code "${promo.code}" copied — launch ${promo.storeName} to apply`);
    setTimeout(() => {
      setCopiedCodeId((curr) => (curr === promo.id ? null : curr));
    }, 2600);
  };

  const handleSharePromo = async (promo: PromoCode, e: React.MouseEvent) => {
    e.stopPropagation();
    await copyToClipboard(formatPromoShareText(promo));
    setSharedId(promo.id);
    onNotify?.(`Promo code "${promo.code}" summary copied to share`);
    setTimeout(() => {
      setSharedId((curr) => (curr === promo.id ? null : curr));
    }, 2200);
  };

  const handlePromoVote = (promo: PromoCode, vote: 'works' | 'expired', e: React.MouseEvent) => {
    e.stopPropagation();
    setPromoVotes((prev) => ({ ...prev, [promo.id]: vote }));
    onNotify?.(
      vote === 'works'
        ? `Marked ${promo.code} as working — thank you!`
        : `Flagged ${promo.code} as expired — thanks for helping shoppers.`
    );
  };

  return (
    <div id="promo-codes-view" className="w-full max-w-7xl mx-auto py-4 sm:py-6">
      {/* Top Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="p-2 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-400/30">
              <Tag className="w-5 h-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Verified Promo Codes
            </h1>
          </div>
          <p className="text-sm sm:text-base text-slate-300">
            One-click Copy &amp; Shop checkout codes with transparent terms and real expiration dates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowArchNotice(true)}
          className="self-start sm:self-center min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131a2c] hover:bg-[#1a243d] border border-[#263452] text-sm font-bold text-slate-200 transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span>How We Verify</span>
        </button>
      </div>

      {/* Sticky Search & Filter Bar (Mobile-Friendly) */}
      <div className="sticky top-[112px] md:top-[122px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 bg-[#090c14]/95 backdrop-blur-md border-b border-[#1c253a] mb-6 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="promo-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stores or promo codes (e.g. Walmart, WOWFRESH, Sephora, Chewy)..."
              className="w-full min-h-[46px] pl-10 pr-10 py-2.5 rounded-xl bg-[#111726] border border-[#25324e] focus:border-blue-500 text-sm sm:text-base text-white placeholder-slate-400 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear promo search"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Store Select & Toggles */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <select
              aria-label="Filter promo codes by store"
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="min-h-[46px] px-3.5 rounded-xl bg-[#111726] border border-[#25324e] text-sm font-semibold text-slate-100 focus:border-blue-500 focus:outline-none shrink-0"
            >
              <option value="all">All Stores ({stores.length || 'Major'})</option>
              {stores.map((store) => (
                <option key={store} value={store.toLowerCase()}>
                  {store}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              className={`min-h-[46px] px-3.5 rounded-xl border text-sm font-bold transition-colors flex items-center gap-1.5 shrink-0 ${
                verifiedOnly
                  ? 'bg-sky-500/15 text-sky-200 border-sky-400/40'
                  : 'bg-[#111726] text-slate-300 border-[#25324e] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Verified</span>
            </button>

            {expiredCount > 0 && (
              <button
                type="button"
                onClick={() => setShowExpired(!showExpired)}
                className={`min-h-[46px] px-3.5 rounded-xl border text-sm font-semibold transition-colors shrink-0 ${
                  showExpired
                    ? 'bg-rose-500/15 text-rose-200 border-rose-500/40'
                    : 'bg-[#111726] text-slate-400 border-[#25324e] hover:text-slate-200'
                }`}
              >
                {showExpired ? 'Hide Expired' : `Show Expired (${expiredCount})`}
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-sm font-bold transition-all active:scale-95 shrink-0 ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-950/50'
                  : 'bg-[#121829] hover:bg-[#1a233b] border-[#24304a] text-slate-200 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between mb-4 text-sm text-slate-400">
        <span>
          Showing <strong className="text-white font-bold">{displayedCodes.length}</strong>{' '}
          {showExpired ? 'total' : 'active'} {verifiedOnly ? 'verified' : ''} promo{' '}
          {displayedCodes.length === 1 ? 'code' : 'codes'}
        </span>
        {(selectedStore !== 'all' || searchQuery || selectedCategory !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSelectedStore('all');
            }}
            className="text-blue-400 hover:text-blue-300 font-bold text-sm"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Promo Codes Grid */}
      {isLoading ? (
        <DealCardSkeleton count={6} columns={3} />
      ) : displayedCodes.length === 0 ? (
        <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
          <Tag className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-white mb-1.5">
            {selectedStore !== 'all'
              ? `No active promo codes for "${selectedStore}" right now`
              : 'No matching active promo codes'}
          </h3>
          <p className="text-sm sm:text-base text-slate-400 max-w-md mx-auto mb-5">
            We hide expired codes automatically so you don’t waste time at checkout. Try clearing filters or checking another store.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedStore('all');
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors"
            >
              Show All Active Codes
            </button>
            {expiredCount > 0 && !showExpired && (
              <button
                type="button"
                onClick={() => setShowExpired(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2c3c5f] text-slate-200 text-sm font-bold transition-colors"
              >
                Include Expired ({expiredCount})
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {displayedCodes.map((promo) => {
            const isCopied = copiedCodeId === promo.id;
            const isShared = sharedId === promo.id;
            const isVerified = promo.verificationStatus === 'VERIFIED';
            const expired = isPromoExpiredNow(promo);
            const vote = promoVotes[promo.id];
            const expiryText = formatExpirationShort(promo.expirationDate);

            return (
              <article
                key={promo.id}
                id={`promo-card-${promo.id}`}
                onClick={() => {
                  if (!expired) {
                    void copyToClipboard(promo.code);
                    window.open(promo.storeUrl, '_blank', 'noopener,noreferrer');
                  }
                }}
                className={`snagz-card group flex flex-col justify-between rounded-2xl p-5 sm:p-6 cursor-pointer relative ${
                  expired ? 'opacity-65 hover:opacity-90 border-rose-500/25' : 'hover:-translate-y-0.5'
                }`}
              >
                <div>
                  {/* Store Identity + Share */}
                  <div className="flex items-start justify-between gap-2 mb-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#0a0e18] border border-[#24304a] flex items-center justify-center p-1.5 shrink-0">
                        <img
                          src={promo.storeLogo}
                          alt={promo.storeName}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-contain rounded"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-base font-extrabold text-white block truncate group-hover:text-blue-300 transition-colors">
                          {promo.storeName}
                        </span>
                        <span className="text-xs text-slate-400 truncate block">
                          {safeHostname(promo.storeUrl)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleSharePromo(promo, e)}
                      aria-label={`Share ${promo.storeName} promo code`}
                      title="Share promo code"
                      className={`min-w-[38px] min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all active:scale-95 shrink-0 ${
                        isShared
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                          : 'bg-[#172034] text-slate-300 hover:text-white border-[#26334f]'
                      }`}
                    >
                      {isShared ? <Check className="w-4 h-4 text-sky-300" /> : <Share2 className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* High-Contrast Status Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
                    {expired ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-bold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Expired</span>
                      </span>
                    ) : (
                      <>
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-bold">
                            <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs font-bold">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-300" />
                            <span>Unverified</span>
                          </span>
                        )}
                        {promo.isStaffPick && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-bold">
                            <Flame className="w-3.5 h-3.5 text-amber-300" />
                            <span>Hot Code</span>
                          </span>
                        )}
                        {promo.discountType === 'FREE_SHIPPING' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1a243b] border border-[#2d3e61] text-slate-200 text-xs font-bold">
                            <Truck className="w-3.5 h-3.5 text-sky-300" />
                            <span>Free Shipping</span>
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Bold Discount Callout + Code Box */}
                  <div className="mb-3.5 p-3.5 rounded-xl bg-[#0a0f1c] border border-[#202b44] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-400">Discount</div>
                      <div
                        className={`text-xl sm:text-2xl font-black tracking-tight ${
                          expired ? 'text-slate-400 line-through' : 'text-sky-300'
                        }`}
                      >
                        {promo.discount}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-slate-400">Code</div>
                      <div className="text-base sm:text-lg font-black text-white tracking-wider font-mono">
                        {promo.code}
                      </div>
                    </div>
                  </div>

                  {/* Description & Terms */}
                  <p className="text-sm text-slate-200 line-clamp-2 leading-relaxed mb-2">
                    {promo.description}
                  </p>
                  {promo.restrictions && (
                    <div className="flex items-start gap-1.5 text-xs text-amber-200/90 mb-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
                      <span>{promo.restrictions}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-2">
                    {promo.minPurchase && (
                      <span>
                        Min. <strong className="text-slate-200">${promo.minPurchase}</strong>
                      </span>
                    )}
                    {expiryText && (
                      <span
                        className={`inline-flex items-center gap-1 ${
                          expired ? 'text-rose-300 font-semibold' : ''
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{expiryText}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* One-Click Copy & Shop + Community Quick-Vote */}
                <div className="pt-4 border-t border-[#1e283e] mt-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      id={`btn-copy-promo-${promo.id}`}
                      type="button"
                      disabled={expired}
                      onClick={(e) => handleCopyCode(promo, e)}
                      className={`flex-1 min-h-[44px] py-2.5 px-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                        isCopied
                          ? 'bg-sky-500/20 border border-sky-400/60 text-sky-100'
                          : expired
                            ? 'bg-[#151c2d] border border-[#222c42] text-slate-500 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/50'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-4 h-4 text-sky-300" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>

                    <a
                      href={promo.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => { e.stopPropagation(); void copyToClipboard(promo.code); }}
                      className="min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2c3d61] text-slate-100 hover:text-white text-sm font-bold transition-all active:scale-[0.98] flex items-center gap-1.5 shrink-0"
                      title={`Shop ${promo.storeName}`}
                    >
                      <span>Shop</span>
                      <ExternalLink className="w-4 h-4 text-sky-300" />
                    </a>
                  </div>

                  {/* Quick Community Validation */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#1b2438] text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handlePromoVote(promo, 'works', e)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 transition-all active:scale-95 ${
                          vote === 'works'
                            ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                            : 'bg-[#141c2e] text-slate-300 hover:text-white border-[#24304a]'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Worked</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handlePromoVote(promo, 'expired', e)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 transition-all active:scale-95 ${
                          vote === 'expired'
                            ? 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                            : 'bg-[#141c2e] text-slate-400 hover:text-rose-200 border-[#24304a]'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Expired</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setSelectedPromoForDetails(promo); }}
                      className="text-slate-400 hover:text-white font-medium"
                    >
                      Terms →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Promo Details Modal */}
      {selectedPromoForDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedPromoForDetails(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#111726] border border-[#263452] rounded-2xl p-5 sm:p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              aria-label="Close promo details"
              onClick={() => setSelectedPromoForDetails(null)}
              className="absolute top-4 right-4 min-w-[38px] min-h-[38px] rounded-xl text-slate-400 hover:text-white hover:bg-[#1a243b] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[#1e283e]">
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#0a0e18] border border-[#24304a] flex items-center justify-center p-1.5 shrink-0">
                <img
                  src={selectedPromoForDetails.storeLogo}
                  alt={selectedPromoForDetails.storeName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded"
                />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  {selectedPromoForDetails.storeName}
                </h2>
                <div className="text-sm font-bold text-sky-300">
                  {selectedPromoForDetails.discount}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0a0f1c] border border-dashed border-blue-400/50 flex items-center justify-between gap-3 mb-4">
              <div>
                <span className="text-xs text-slate-400 font-semibold block">Coupon Code</span>
                <div className="text-2xl font-mono font-black text-white tracking-widest">
                  {selectedPromoForDetails.code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(selectedPromoForDetails)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all ${
                  copiedCodeId === selectedPromoForDetails.id
                    ? 'bg-sky-500/20 border border-sky-400/60 text-sky-100'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {copiedCodeId === selectedPromoForDetails.id ? (
                  <>
                    <Check className="w-4 h-4 text-sky-300" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>

            <div className="mb-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Offer Details
              </h4>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {selectedPromoForDetails.description}
              </p>
            </div>

            {selectedPromoForDetails.restrictions && (
              <div className="mb-4 p-3.5 rounded-xl bg-[#151d30] border border-[#24304a]">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Terms &amp; Restrictions
                </h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {selectedPromoForDetails.restrictions}
                </p>
              </div>
            )}

            <div className="mb-5 p-3.5 rounded-xl bg-[#0e1526] border border-[#233252] text-sm text-slate-300 space-y-1">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-sky-200">
                  {isPromoExpiredNow(selectedPromoForDetails)
                    ? 'Expired Code'
                    : selectedPromoForDetails.verificationStatus === 'VERIFIED'
                      ? 'Source-Verified Code'
                      : 'Unverified Code'}
                </span>
              </div>
              <div>
                Source:{' '}
                <span className="text-white font-semibold">
                  {selectedPromoForDetails.verificationSource.replace(/_/g, ' ')}
                </span>
              </div>
              {selectedPromoForDetails.expirationDate && (
                <div>
                  Expires:{' '}
                  <span className="text-slate-200 font-semibold">
                    {selectedPromoForDetails.expirationDate}
                  </span>
                </div>
              )}
            </div>

            <a
              href={selectedPromoForDetails.storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <span>Shop at {selectedPromoForDetails.storeName}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}

      {/* How We Verify Modal */}
      {showArchNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowArchNotice(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#111726] border border-[#263452] rounded-2xl p-5 sm:p-6 shadow-2xl relative"
          >
            <button
              type="button"
              aria-label="Close verification details"
              onClick={() => setShowArchNotice(false)}
              className="absolute top-4 right-4 min-w-[38px] min-h-[38px] rounded-xl text-slate-400 hover:text-white hover:bg-[#1a243b] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-[#1e283e]">
              <div className="p-2 rounded-xl bg-blue-500/15 text-sky-300 border border-blue-400/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">How Snagz Verifies Promo Codes</h3>
                <p className="text-xs text-slate-400">Honest sourcing, real expirations, zero fake codes</p>
              </div>
            </div>

            <div className="text-sm text-slate-300 space-y-3 leading-relaxed">
              <p>
                Every promo code lists its merchant terms and expiration date clearly. Expired codes are hidden by default and transparently flagged if you choose to inspect them.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                <li><strong>Official Retailer Promos:</strong> Published member and welcome offers directly from merchant portals.</li>
                <li><strong>Real Expiration Enforcement:</strong> Past-date codes are automatically separated from active checkout offers.</li>
                <li><strong>Community Validation:</strong> Shoppers can tap <em>Worked</em> or <em>Expired</em> on any card to keep accuracy high.</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setShowArchNotice(false)}
              className="mt-5 w-full min-h-[44px] py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2b3c5e] text-sm font-bold text-white transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
